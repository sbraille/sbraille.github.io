import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import dns from 'dns';
import { Readable } from 'stream';
import { execFile } from 'child_process';
import { promisify } from 'util';
import nodemailer from 'nodemailer';
import { GoogleGenAI } from '@google/genai';
import { initializeApp as initFirebaseAdminApp, getApps as getFirebaseAdminApps, getApp as getFirebaseAdminApp } from 'firebase-admin/app';
import { getAuth as getFirebaseAdminAuth } from 'firebase-admin/auth';
import firebaseAppletConfig from './firebase-applet-config.json' with { type: 'json' };
import { SBRAILLE_TOUR_SLIDES, getTourSlideById, type TourLanguage } from './src/data/sbrailleTourData.ts';
import { getBusinessShowcaseSceneById } from './src/data/businessShowcaseData.ts';

const firebaseAdminApp =
  getFirebaseAdminApps().length > 0
    ? getFirebaseAdminApp()
    : initFirebaseAdminApp({ projectId: firebaseAppletConfig.projectId });
const firebaseAdminAuth = getFirebaseAdminAuth(firebaseAdminApp);
import {
  DEFAULT_ADMIN_SYSTEM_CONFIG,
  DEFAULT_ADMIN_EMAIL_SETTINGS,
  DEFAULT_USER_PROFILE_TEMPLATES,
  calculateExpirationIsoFromDuration,
  isPersonalUseRestrictedUser,
  type AdminSystemConfig,
  type AdminEmailSettings,
  type AdminAuditEntry,
  type AdminTelemetrySummary,
  type GlobalCustomBrailleRule,
  type InstitutionalLicenseRecord,
  type InstitutionalLicensePlan,
  type RegisteredSBrailleUser,
  type RetainedUserFile24h,
  type AdminEmailAlertRecord,
  type AdminEmailEventType,
  type UserProfilePresetId,
  type AccessDurationUnit,
  type UserRequestType,
  type UserDeviceAndIpInfo,
  type UserAccountStatus,
  type UserFeaturePermissions,
  type UserUsageLimits,
} from './src/types/adminConfig.ts';

const execFileAsync = promisify(execFile);

const FFMPEG_BIN: string = (() => {
  for (const candidate of ['/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/opt/homebrew/bin/ffmpeg']) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return 'ffmpeg';
})();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const WELCOME_AUDIO_DIR = path.resolve(__dirname, 'public', 'welcome-audio');
const DIST_WELCOME_AUDIO_DIR = path.resolve(__dirname, 'dist', 'welcome-audio');
const WELCOME_AUDIO_TMP_DIR = path.join(os.tmpdir(), 'sbraille-welcome-audio');
const FAREWELL_AUDIO_DIR = path.resolve(__dirname, 'public', 'farewell-audio');
const DIST_FAREWELL_AUDIO_DIR = path.resolve(__dirname, 'dist', 'farewell-audio');
const FAREWELL_AUDIO_TMP_DIR = path.join(os.tmpdir(), 'sbraille-farewell-audio');
const TOUR_AUDIO_DIR = path.resolve(__dirname, 'public', 'tour-audio');
const DIST_TOUR_AUDIO_DIR = path.resolve(__dirname, 'dist', 'tour-audio');
const TOUR_AUDIO_TMP_DIR = path.join(os.tmpdir(), 'sbraille-tour-audio');
const TOUR_VIDEO_DIR = path.join(os.tmpdir(), 'sbraille-tour-video');
const BUSINESS_SHOWCASE_DIR = path.resolve(__dirname, 'public', 'business-showcase');
const DIST_BUSINESS_SHOWCASE_DIR = path.resolve(__dirname, 'dist', 'business-showcase');
const DEMO_AUDIO_DIR = path.resolve(__dirname, 'public', 'demo-audio');
const DIST_DEMO_AUDIO_DIR = path.resolve(__dirname, 'dist', 'demo-audio');
const DEMO_VIDEO_DIR = path.resolve(__dirname, 'public', 'demo-video');
const DIST_DEMO_VIDEO_DIR = path.resolve(__dirname, 'dist', 'demo-video');
const NATURAL_VOICES = [
  { id: 'Kore', label: 'Kore (Natural Warm Female)', style: 'Warm, joyful, welcoming female narrator' },
  { id: 'Puck', label: 'Puck (Natural Friendly Male)', style: 'Friendly, encouraging, clear male narrator' },
  { id: 'Zephyr', label: 'Zephyr (Natural Bright Voice)', style: 'Bright, articulate, uplifting narrator' },
  { id: 'Charon', label: 'Charon (Natural Deep Male)', style: 'Calm, resonant, reassuring deep male narrator' },
  { id: 'Fenrir', label: 'Fenrir (Natural Expressive Male)', style: 'Expressive, confident, crisp male narrator' },
] as const;

const WELCOME_SPOKEN_SCRIPT =
  'Welcome to S Braille, Version 1.0! Every dot, every device, everywhere — your universal Braille transcriber, made with love and care by Shahid Sohail Zafar. Ready whenever you are.';

const FAREWELL_VARIATIONS = [
  {
    id: 'Kore',
    label: 'Kore (Natural Warm Female)',
    style: 'Warm, heartfelt, gentle closing female narrator with a tender, sincere tone',
    musicTitle: 'Twilight C-Major Chime',
    script:
      'Thank you for using S Braille, Version 1.0. May every dot bring clarity and light to your work. Made with love and care by Shahid Sohail Zafar. Allah Hafiz, and see you again soon.',
  },
  {
    id: 'Puck',
    label: 'Puck (Natural Friendly Male)',
    style: 'Friendly, gracious, comforting closing male narrator with a warm smile in the voice',
    musicTitle: 'Soft Lydian Harp Cadence',
    script:
      'Closing S Braille, Version 1.0. Your Braille journey is always safe and ready whenever you return. Warm wishes from Shahid Sohail Zafar. Take care, and Allah Hafiz.',
  },
  {
    id: 'Zephyr',
    label: 'Zephyr (Natural Bright Voice)',
    style: 'Serene, uplifting, gentle parting narrator with peaceful warmth',
    musicTitle: 'Sunset Bell Harmonics',
    script:
      'You are leaving S Braille, Version 1.0 — every dot, every device, everywhere. Wishing you peace, ease, and inspiration until next time. Allah Hafiz!',
  },
  {
    id: 'Charon',
    label: 'Charon (Natural Deep Male)',
    style: 'Calm, resonant, reassuring deep male narrator delivering a dignified warm farewell',
    musicTitle: 'Evening Lullaby Chord',
    script:
      'S Braille, Version 1.0 is now signing off. Thank you for writing and reading with us today. Crafted with care by Shahid Sohail Zafar. Stay blessed, and Allah Hafiz.',
  },
  {
    id: 'Fenrir',
    label: 'Fenrir (Natural Expressive Male)',
    style: 'Expressive, appreciative, kind male narrator closing with warmth and gratitude',
    musicTitle: 'Serene Closing Resolution',
    script:
      'Thank you for spending time with S Braille, Version 1.0. May your words reach every fingertip with grace. Until we meet again — Allah Hafiz!',
  },
] as const;

const TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts'] as const;

interface CachedVoiceAudio {
  audioBase64: string;
  mimeType: string;
  voiceId: string;
  voiceLabel: string;
  modelUsed?: string;
}

const voiceCache = new Map<string, CachedVoiceAudio>();
const farewellVoiceCache = new Map<string, CachedVoiceAudio>();

function wrapPcmAsWavIfNeeded(rawBuf: Buffer, mimeType: string): { wavBuf: Buffer; mimeType: string } {
  if (rawBuf.length >= 4 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return { wavBuf: rawBuf, mimeType: 'audio/wav' };
  }

  let sampleRate = 24000;
  const rateMatch = /rate=(\d+)/i.exec(mimeType || '');
  if (rateMatch) {
    const parsed = parseInt(rateMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000) {
      sampleRate = parsed;
    }
  }

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = rawBuf.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);

  return { wavBuf: Buffer.concat([header, rawBuf]), mimeType: 'audio/wav' };
}

function readDiskCachedVoice(voiceId: string, voiceLabel: string): CachedVoiceAudio | null {
  const fileName = `welcome-${voiceId.toLowerCase()}.wav`;
  const candidates = [
    path.join(WELCOME_AUDIO_DIR, fileName),
    path.join(DIST_WELCOME_AUDIO_DIR, fileName),
    path.join(WELCOME_AUDIO_TMP_DIR, fileName),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const buf = fs.readFileSync(filePath);
        if (buf.length > 44) {
          return {
            audioBase64: buf.toString('base64'),
            mimeType: 'audio/wav',
            voiceId,
            voiceLabel,
            modelUsed: 'disk-cache',
          };
        }
      }
    } catch {
      // Try next candidate directory
    }
  }
  return null;
}

function writeDiskCachedVoice(voiceId: string, wavBuf: Buffer) {
  const fileName = `welcome-${voiceId.toLowerCase()}.wav`;
  for (const dir of [WELCOME_AUDIO_DIR, WELCOME_AUDIO_TMP_DIR]) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, fileName), wavBuf);
      return;
    } catch {
      // Fallback to writable tmp directory in read-only production containers
    }
  }
}

function readDiskCachedFarewellVoice(voiceId: string, voiceLabel: string): CachedVoiceAudio | null {
  const fileName = `farewell-${voiceId.toLowerCase()}.wav`;
  const candidates = [
    path.join(FAREWELL_AUDIO_DIR, fileName),
    path.join(DIST_FAREWELL_AUDIO_DIR, fileName),
    path.join(FAREWELL_AUDIO_TMP_DIR, fileName),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const buf = fs.readFileSync(filePath);
        if (buf.length > 44) {
          return {
            audioBase64: buf.toString('base64'),
            mimeType: 'audio/wav',
            voiceId,
            voiceLabel,
            modelUsed: 'disk-cache',
          };
        }
      }
    } catch {
      // Try next candidate directory
    }
  }
  return null;
}

function writeDiskCachedFarewellVoice(voiceId: string, wavBuf: Buffer) {
  const fileName = `farewell-${voiceId.toLowerCase()}.wav`;
  for (const dir of [FAREWELL_AUDIO_DIR, FAREWELL_AUDIO_TMP_DIR]) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, fileName), wavBuf);
      return;
    } catch {
      // Fallback to writable tmp directory in read-only production containers
    }
  }
}

interface TourAudioDiskLocation {
  filePath: string;
  ext: 'mp3' | 'wav';
  mimeType: 'audio/mpeg' | 'audio/wav';
  staticUrl: string;
}

const tourVoiceCache = new Map<string, CachedVoiceAudio & { staticUrl?: string }>();

function sanitizeSlideId(slideId: string): string {
  return slideId.replace(/[^a-zA-Z0-9_-]/g, '');
}

function findExistingTourAudio(lang: TourLanguage, slideId: string): TourAudioDiskLocation | null {
  const safeSlide = sanitizeSlideId(slideId);
  const dirs = [TOUR_AUDIO_DIR, DIST_TOUR_AUDIO_DIR, TOUR_AUDIO_TMP_DIR];
  const formats: Array<{ ext: 'mp3' | 'wav'; mimeType: 'audio/mpeg' | 'audio/wav'; minBytes: number }> = [
    { ext: 'mp3', mimeType: 'audio/mpeg', minBytes: 256 },
    { ext: 'wav', mimeType: 'audio/wav', minBytes: 44 },
  ];

  for (const dir of dirs) {
    for (const fmt of formats) {
      const filePath = path.join(dir, lang, `${safeSlide}.${fmt.ext}`);
      try {
        if (fs.existsSync(filePath) && fs.statSync(filePath).size > fmt.minBytes) {
          return {
            filePath,
            ext: fmt.ext,
            mimeType: fmt.mimeType,
            staticUrl: `/tour-audio/${lang}/${safeSlide}.${fmt.ext}`,
          };
        }
      } catch {
        // Continue checking remaining locations
      }
    }
  }
  return null;
}

function readDiskCachedTourVoice(
  lang: TourLanguage,
  slideId: string,
  voiceId: string,
  voiceLabel: string
): (CachedVoiceAudio & { staticUrl: string }) | null {
  const found = findExistingTourAudio(lang, slideId);
  if (!found) return null;
  try {
    const buf = fs.readFileSync(found.filePath);
    if (buf.length > 44) {
      return {
        audioBase64: buf.toString('base64'),
        mimeType: found.mimeType,
        voiceId,
        voiceLabel,
        modelUsed: 'disk-cache',
        staticUrl: found.staticUrl,
      };
    }
  } catch {
    // Ignore disk cache read errors
  }
  return null;
}

function writeDiskCachedTourVoice(lang: TourLanguage, slideId: string, wavBuf: Buffer): string {
  const safeSlide = sanitizeSlideId(slideId);
  for (const baseDir of [TOUR_AUDIO_DIR, TOUR_AUDIO_TMP_DIR]) {
    try {
      const dir = path.join(baseDir, lang);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${safeSlide}.wav`), wavBuf);
      return `/tour-audio/${lang}/${safeSlide}.wav`;
    } catch {
      // Fallback to writable tmp directory in read-only production containers
    }
  }
  return `/tour-audio/${lang}/${safeSlide}.wav`;
}

// ============================================================================
// Secure Admin Authentication, One-Time Claim Bootstrap & System Config Store
// ============================================================================

const ADMIN_SESSION_SECRET: string =
  (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim().length >= 16
    ? process.env.ADMIN_SESSION_SECRET.trim()
    : '') ||
  crypto
    .createHash('sha256')
    .update('sbraille-v1-admin-session-secret-shahid-sohail-zafar-2026')
    .digest('hex');

const PERSISTENT_DATA_DIR = path.resolve(__dirname, 'data');
try {
  fs.mkdirSync(PERSISTENT_DATA_DIR, { recursive: true });
} catch {
  // Ignore mkdir errors in read-only filesystems
}

const ADMIN_CONFIG_PERSISTENT_FILE = path.join(PERSISTENT_DATA_DIR, 'sbraille-admin-system-config.json');
const ADMIN_CONFIG_TMP_FILE = path.join(os.tmpdir(), 'sbraille-admin-system-config.json');
const PUBLIC_VERSION_JSON_FILE = path.resolve(__dirname, 'public', 'version.json');
const DIST_VERSION_JSON_FILE = path.resolve(__dirname, 'dist', 'version.json');
const DOCS_BUILD_INFO_FILE = path.resolve(__dirname, 'docs', 'build-info.json');

interface ClaimedAdminCredential {
  username: string;
  salt: string;
  hashHex: string;
  claimedAt: string;
}

// Default scrypt salt & 64-byte hash for owner/admin account (username: sbraille)
const OWNER_DEFAULT_USERNAME = 'sbraille';
const OWNER_DEFAULT_SCRYPT_SALT = 'sbraille-owner-v1-salt';
const OWNER_DEFAULT_SCRYPT_HASH_HEX =
  'da178538037cfcd1bfdce1768c41a4cb36277071fa1bf1627a422a75943ef0651e01f30c873e1bdc99361b8d983c6f77e67ed5e5bd94a2245351f855677dd967';

const ADMIN_CREDENTIAL_PERSISTENT_FILE = path.join(PERSISTENT_DATA_DIR, 'sbraille-admin-credential-v2.json');
const ADMIN_CREDENTIAL_TMP_FILE = path.join(os.tmpdir(), 'sbraille-admin-credential-v2.json');

function loadClaimedAdminCredential(): ClaimedAdminCredential {
  for (const filePath of [ADMIN_CREDENTIAL_PERSISTENT_FILE, ADMIN_CREDENTIAL_TMP_FILE]) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (
          parsed &&
          typeof parsed.username === 'string' &&
          typeof parsed.salt === 'string' &&
          typeof parsed.hashHex === 'string'
        ) {
          return parsed;
        }
      }
    } catch {
      // Try next candidate
    }
  }
  return {
    username: OWNER_DEFAULT_USERNAME,
    salt: OWNER_DEFAULT_SCRYPT_SALT,
    hashHex: OWNER_DEFAULT_SCRYPT_HASH_HEX,
    claimedAt: '2026-12-01T00:00:00.000Z',
  };
}

function persistClaimedAdminCredential(cred: ClaimedAdminCredential | null): void {
  if (!cred) return;
  const serialized = JSON.stringify(cred, null, 2);
  for (const filePath of [ADMIN_CREDENTIAL_PERSISTENT_FILE, ADMIN_CREDENTIAL_TMP_FILE]) {
    try {
      fs.writeFileSync(filePath, serialized, 'utf8');
    } catch {
      // Ignore write error on read-only fs
    }
  }
}

let claimedAdminCredential: ClaimedAdminCredential | null = loadClaimedAdminCredential();
let adminSessionEpoch = 1;

interface LoginAttemptRecord {
  count: number;
  lockedUntilMs: number;
}
const loginAttemptsByIp = new Map<string, LoginAttemptRecord>();

function parseTimestampMs(iso: unknown): number {
  if (typeof iso !== 'string' || !iso.trim()) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function getNewestReleaseInfo(current: AdminSystemConfig['releaseInfo']): AdminSystemConfig['releaseInfo'] {
  let best = { ...current };
  let bestMs = parseTimestampMs(best.updatedAt);

  const candidates: Array<{ filePath: string; isBuildInfo?: boolean }> = [
    { filePath: DIST_VERSION_JSON_FILE },
    { filePath: PUBLIC_VERSION_JSON_FILE },
    { filePath: DOCS_BUILD_INFO_FILE, isBuildInfo: true },
  ];

  for (const cand of candidates) {
    try {
      if (!fs.existsSync(cand.filePath)) continue;
      const raw = JSON.parse(fs.readFileSync(cand.filePath, 'utf8'));
      if (!raw || typeof raw !== 'object') continue;
      const updatedIso = cand.isBuildInfo
        ? (typeof raw.builtAtIso === 'string' ? raw.builtAtIso : '')
        : (typeof raw.updatedAt === 'string' ? raw.updatedAt : '');
      const candMs = parseTimestampMs(updatedIso);
      if (candMs > bestMs) {
        bestMs = candMs;
        best = {
          version: (typeof raw.version === 'string' && raw.version.trim()) || best.version,
          buildId:
            (typeof raw.buildId === 'string' && raw.buildId.trim()) ||
            `${(typeof raw.version === 'string' && raw.version.trim()) || best.version}-${updatedIso.replace(/[^0-9]/g, '').slice(0, 14)}`,
          updatedAt: updatedIso,
          releaseNotes:
            (typeof raw.releaseNotes === 'string' && raw.releaseNotes.trim()) || best.releaseNotes,
        };
      }
    } catch {
      // Ignore unreadable version candidate files
    }
  }

  return best;
}

function loadInitialAdminConfig(): AdminSystemConfig {
  const base: AdminSystemConfig = JSON.parse(JSON.stringify(DEFAULT_ADMIN_SYSTEM_CONFIG));
  base.releaseInfo = getNewestReleaseInfo(base.releaseInfo);
  for (const filePath of [ADMIN_CONFIG_PERSISTENT_FILE, ADMIN_CONFIG_TMP_FILE]) {
    try {
      if (fs.existsSync(filePath)) {
        const saved = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (saved && typeof saved === 'object') {
          const cleanedLicenses = Array.isArray(saved.licenses)
            ? saved.licenses.filter((l: { id?: string; code?: string }) => l?.id !== 'lic-akab-press-01' && l?.code !== 'SBR-PRO-AKAB-2026-PK01')
            : [];
          const mergedRelease = getNewestReleaseInfo({
            ...base.releaseInfo,
            ...(saved.releaseInfo || {}),
          });
          return {
            ...base,
            ...saved,
            emailSettings: { ...DEFAULT_ADMIN_EMAIL_SETTINGS, ...(saved.emailSettings || {}) },
            licensing: { ...base.licensing, ...(saved.licensing || {}) },
            brailleDefaults: { ...base.brailleDefaults, ...(saved.brailleDefaults || {}) },
            hardwareDefaults: { ...base.hardwareDefaults, ...(saved.hardwareDefaults || {}) },
            audioAndBroadcast: { ...base.audioAndBroadcast, ...(saved.audioAndBroadcast || {}) },
            releaseInfo: mergedRelease,
            securityPolicy: { ...base.securityPolicy, ...(saved.securityPolicy || {}) },
            globalCustomRules: Array.isArray(saved.globalCustomRules)
              ? saved.globalCustomRules
              : base.globalCustomRules,
            licenses: cleanedLicenses,
          };
        }
      }
    } catch {
      // Try next file path
    }
  }
  return base;
}

let adminSystemConfig: AdminSystemConfig = loadInitialAdminConfig();

function persistAdminConfigToTmp(): void {
  const serialized = JSON.stringify(adminSystemConfig, null, 2);
  for (const filePath of [ADMIN_CONFIG_PERSISTENT_FILE, ADMIN_CONFIG_TMP_FILE]) {
    try {
      fs.writeFileSync(filePath, serialized, 'utf8');
    } catch {
      // Ignore read-only fs errors
    }
  }
}

const USERS_STORE_PERSISTENT_FILE = path.join(PERSISTENT_DATA_DIR, 'sbraille-registered-users.json');
const USERS_STORE_TMP_FILE = path.join(os.tmpdir(), 'sbraille-registered-users.json');
const DELETED_USERS_PERSISTENT_FILE = path.join(PERSISTENT_DATA_DIR, 'sbraille-deleted-users.json');
const DELETED_USERS_TMP_FILE = path.join(os.tmpdir(), 'sbraille-deleted-users.json');
const FILES_24H_PERSISTENT_FILE = path.join(PERSISTENT_DATA_DIR, 'sbraille-user-files-24h.json');
const FILES_24H_TMP_FILE = path.join(os.tmpdir(), 'sbraille-user-files-24h.json');
const EMAIL_ALERTS_PERSISTENT_FILE = path.join(PERSISTENT_DATA_DIR, 'sbraille-email-alerts.json');
const EMAIL_ALERTS_TMP_FILE = path.join(os.tmpdir(), 'sbraille-email-alerts.json');
const LICENSE_KEYPAIR_PERSISTENT_FILE = path.join(PERSISTENT_DATA_DIR, 'sbraille-license-keypair.json');
const LICENSE_KEYPAIR_TMP_FILE = path.join(os.tmpdir(), 'sbraille-license-keypair.json');
const STRICT_PRO_OFFLINE_MAX_MS = 24 * 60 * 60 * 1000;

interface LicenseSigningKeypair {
  privateKey: crypto.KeyObject;
  publicKeySpkiB64: string;
}

function loadOrCreateLicenseKeypair(): LicenseSigningKeypair {
  const envPrivPem =
    typeof process.env.SBRAILLE_LICENSE_PRIVATE_KEY_PEM === 'string'
      ? process.env.SBRAILLE_LICENSE_PRIVATE_KEY_PEM.trim().replace(/\\n/g, '\n')
      : '';
  if (envPrivPem) {
    try {
      const privateKey = crypto.createPrivateKey(envPrivPem);
      const publicKey = crypto.createPublicKey(privateKey);
      const publicKeySpkiB64 = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
      return { privateKey, publicKeySpkiB64 };
    } catch (err) {
      console.warn('[SBraille License] Invalid SBRAILLE_LICENSE_PRIVATE_KEY_PEM, falling back to persisted keypair.', err);
    }
  }

  for (const filePath of [LICENSE_KEYPAIR_PERSISTENT_FILE, LICENSE_KEYPAIR_TMP_FILE]) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
          privateKeyPem?: string;
          publicKeySpkiB64?: string;
        };
        if (parsed.privateKeyPem && parsed.publicKeySpkiB64) {
          const privateKey = crypto.createPrivateKey(parsed.privateKeyPem);
          return { privateKey, publicKeySpkiB64: parsed.publicKeySpkiB64 };
        }
      }
    } catch {
      // Try next file or regenerate
    }
  }

  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
  });
  const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const publicKeySpkiB64 = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  const serialized = JSON.stringify({ privateKeyPem, publicKeySpkiB64 }, null, 2);
  for (const filePath of [LICENSE_KEYPAIR_PERSISTENT_FILE, LICENSE_KEYPAIR_TMP_FILE]) {
    try {
      fs.writeFileSync(filePath, serialized, { encoding: 'utf8', mode: 0o600 });
    } catch {
      // Ignore write errors on read-only fs
    }
  }
  return { privateKey, publicKeySpkiB64 };
}

const LICENSE_SIGNING_KEYS: LicenseSigningKeypair = loadOrCreateLicenseKeypair();

function issueSignedLicensePass(user: RegisteredSBrailleUser): {
  licensePass: string;
  licensePublicKey: string;
  serverTime: number;
} {
  const now = Date.now();
  const isPro = user.status === 'active' && !isPersonalUseRestrictedUser(user);
  const payload = {
    v: 1 as const,
    uid: user.id,
    email: user.email || '',
    profileId: user.profileId || 'personal-trial',
    isPro,
    isMaster: user.status === 'active' && user.isMasterAccount === true,
    maxPages: Number(user.limits?.maxPagesPerDocument) || (isPro ? 500 : 1),
    issuedAt: now,
    expiresAt: now + STRICT_PRO_OFFLINE_MAX_MS,
    serverTime: now,
  };
  const payloadB64Url = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto.sign('sha256', Buffer.from(payloadB64Url, 'utf8'), {
    key: LICENSE_SIGNING_KEYS.privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  const sigB64Url = signature.toString('base64url');
  return {
    licensePass: `${payloadB64Url}.${sigB64Url}`,
    licensePublicKey: LICENSE_SIGNING_KEYS.publicKeySpkiB64,
    serverTime: now,
  };
}

function loadDeletedUserIds(): Set<string> {
  const set = new Set<string>();
  for (const filePath of [DELETED_USERS_PERSISTENT_FILE, DELETED_USERS_TMP_FILE]) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === 'string' && id.trim()) set.add(id.trim());
          }
        }
      }
    } catch {
      // Ignore read errors
    }
  }
  return set;
}

const deletedUserIds: Set<string> = loadDeletedUserIds();

function persistDeletedUserIds(): void {
  const serialized = JSON.stringify(Array.from(deletedUserIds), null, 2);
  for (const filePath of [DELETED_USERS_PERSISTENT_FILE, DELETED_USERS_TMP_FILE]) {
    try {
      fs.writeFileSync(filePath, serialized, 'utf8');
    } catch {
      // Ignore write errors
    }
  }
}

const CLAIMED_TRIALS_PERSISTENT_FILE = path.join(PERSISTENT_DATA_DIR, 'sbraille-claimed-trials.json');
const CLAIMED_TRIALS_TMP_FILE = path.join(os.tmpdir(), 'sbraille-claimed-trials.json');

interface ClaimedTrialRegistryData {
  userIds: Set<string>;
  emails: Set<string>;
  whatsappNumbers: Set<string>;
}

function normalizePhoneDigits(raw?: string | null): string {
  return String(raw || '').replace(/\D+/g, '');
}

function loadClaimedTrialRegistry(): ClaimedTrialRegistryData {
  const registry: ClaimedTrialRegistryData = {
    userIds: new Set<string>(),
    emails: new Set<string>(),
    whatsappNumbers: new Set<string>(),
  };
  for (const filePath of [CLAIMED_TRIALS_PERSISTENT_FILE, CLAIMED_TRIALS_TMP_FILE]) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.userIds)) {
          for (const id of parsed.userIds) {
            if (typeof id === 'string' && id.trim()) registry.userIds.add(id.trim());
          }
        }
        if (Array.isArray(parsed.emails)) {
          for (const em of parsed.emails) {
            if (typeof em === 'string' && em.trim()) registry.emails.add(em.trim().toLowerCase());
          }
        }
        if (Array.isArray(parsed.whatsappNumbers)) {
          for (const num of parsed.whatsappNumbers) {
            const digits = normalizePhoneDigits(typeof num === 'string' ? num : '');
            if (digits.length >= 8) registry.whatsappNumbers.add(digits);
          }
        }
      }
    } catch {
      // Ignore read errors
    }
  }
  return registry;
}

const claimedTrialRegistry: ClaimedTrialRegistryData = loadClaimedTrialRegistry();

function persistClaimedTrialRegistry(): void {
  const serialized = JSON.stringify(
    {
      userIds: Array.from(claimedTrialRegistry.userIds),
      emails: Array.from(claimedTrialRegistry.emails),
      whatsappNumbers: Array.from(claimedTrialRegistry.whatsappNumbers),
    },
    null,
    2
  );
  for (const filePath of [CLAIMED_TRIALS_PERSISTENT_FILE, CLAIMED_TRIALS_TMP_FILE]) {
    try {
      fs.writeFileSync(filePath, serialized, 'utf8');
    } catch {
      // Ignore write errors
    }
  }
}

function hasUserOrIdentityClaimedTrial(
  user: Partial<RegisteredSBrailleUser>,
  userList: RegisteredSBrailleUser[] = registeredUsers
): boolean {
  if (user.oneDayTrialClaimed === true || Boolean(user.oneDayTrialClaimedAt)) return true;
  const userId = typeof user.id === 'string' ? user.id.trim() : '';
  const normEmail = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
  const waDigits = normalizePhoneDigits(user.fullWhatsapp || user.whatsappNumber || '');

  if (userId && claimedTrialRegistry.userIds.has(userId)) return true;
  if (normEmail && claimedTrialRegistry.emails.has(normEmail)) return true;
  if (waDigits.length >= 8 && claimedTrialRegistry.whatsappNumbers.has(waDigits)) return true;

  return userList.some((other) => {
    if (!other || (other.oneDayTrialClaimed !== true && !other.oneDayTrialClaimedAt)) return false;
    if (userId && other.id === userId) return true;
    if (normEmail && other.email && other.email.trim().toLowerCase() === normEmail) return true;
    const otherWaDigits = normalizePhoneDigits(other.fullWhatsapp || other.whatsappNumber || '');
    if (waDigits.length >= 8 && otherWaDigits.length >= 8 && otherWaDigits === waDigits) return true;
    return false;
  });
}

function recordClaimedTrialIdentity(user: RegisteredSBrailleUser): void {
  if (user.id && user.id.trim()) claimedTrialRegistry.userIds.add(user.id.trim());
  const normEmail = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
  if (normEmail) claimedTrialRegistry.emails.add(normEmail);
  const waDigits = normalizePhoneDigits(user.fullWhatsapp || user.whatsappNumber || '');
  if (waDigits.length >= 8) claimedTrialRegistry.whatsappNumbers.add(waDigits);
  persistClaimedTrialRegistry();
}

function buildServerOneDayTrialWhatsappUrl(user: RegisteredSBrailleUser, expiresAtIso: string): string {
  const expiryPkt = formatPktTimestampForEmail(expiresAtIso);
  const usernameTag = user.username ? ` (@${user.username})` : '';
  const message = `Assalam-o-Alaikum Shahid Sohail Zafar! I have just activated my one-time 1-Day Full Pro Trial on SBraille v1.0 for ${user.fullName}${usernameTag} (active until ${expiryPkt} PKT). Thank you for letting me try SBraille with its full potential!`;
  return `https://wa.me/923005155202?text=${encodeURIComponent(message)}`;
}

async function activateOneDayTrialForUser(
  user: RegisteredSBrailleUser,
  source: 'whatsapp' | 'admin' = 'whatsapp'
): Promise<{ ok: true; expiresAt: string; whatsappUrl: string } | { ok: false; status: number; error: string; alreadyClaimed?: boolean }> {
  refreshUserComputedStatus(user);

  if (user.status === 'banned') {
    return { ok: false, status: 403, error: 'Your account is currently suspended and cannot activate a trial.' };
  }
  if (user.isMasterAccount) {
    return { ok: false, status: 409, error: 'Your account already has permanent full access.' };
  }
  if (user.emailVerified === false) {
    return {
      ok: false,
      status: 403,
      error: 'Please confirm your email address with your 6-digit verification code first before activating your 1-day Pro trial.',
    };
  }
  if (hasUserOrIdentityClaimedTrial(user)) {
    return {
      ok: false,
      status: 409,
      alreadyClaimed: true,
      error: 'Your one-time complimentary 1-Day Full Pro Trial has already been used for this account.',
    };
  }

  const hasActivePaidOrProPlan =
    user.profileId !== 'personal-trial' &&
    (user.durationUnit === 'unlimited' ||
      !user.accessExpiresAt ||
      new Date(user.accessExpiresAt).getTime() > Date.now());
  if (hasActivePaidOrProPlan) {
    return {
      ok: false,
      status: 409,
      error: 'Your account already has an active Pro plan.',
    };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresAtIso = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();
  const fullTpl =
    adminSystemConfig.profileTemplates?.['full-access'] || DEFAULT_USER_PROFILE_TEMPLATES['full-access'];

  user.previousProProfileId = user.profileId;
  user.profileId = 'full-access';
  user.proUpgradeStatus = 'approved';
  user.status = 'active';
  user.durationValue = 1;
  user.durationUnit = 'days';
  user.accessGrantedAt = nowIso;
  user.accessExpiresAt = expiresAtIso;
  user.features = { ...fullTpl.features };
  user.limits = { ...fullTpl.limits };
  user.oneDayTrialClaimed = true;
  user.oneDayTrialClaimedAt = nowIso;
  user.oneDayTrialExpiresAt = expiresAtIso;
  user.oneDayTrialSource = source;
  user.lastActiveAt = nowIso;

  const stamp = formatPktTimestampForEmail(nowIso);
  user.adminNotes = `[1-Day Pro Trial Auto-Activated via ${source === 'whatsapp' ? 'WhatsApp' : 'Admin'} on ${stamp}]${
    user.adminNotes ? ` | ${user.adminNotes}` : ''
  }`.slice(0, 400);

  recordClaimedTrialIdentity(user);
  persistUsersStore();

  const whatsappUrl = buildServerOneDayTrialWhatsappUrl(user, expiresAtIso);

  appendAdminAudit(
    user.username || user.email,
    'Auto-Activated One-Time 1-Day Pro Trial',
    `${user.fullName} (@${user.username}, ${user.email}, ${user.fullWhatsapp}) automatically activated their one-time 24-hour Full Pro Trial via ${source}. Expires ${formatPktTimestampForEmail(expiresAtIso)}.`,
    'success'
  );

  void dispatchLicenseLifecycleEmailToUserAndAdmin(
    user,
    'one-day-trial-activated',
    `Your one-time 1-Day Full Pro Trial was activated automatically and runs for 24 hours (until ${formatPktTimestampForEmail(expiresAtIso)} PKT). Afterwards, your account will smoothly return to your Free Forever Personal Edition.`
  );

  return { ok: true, expiresAt: expiresAtIso, whatsappUrl };
}

const MASTER_USER_ID = 'usr-master-shahid';
const LEGACY_STATIC_MASTER_TOKEN = 'utok_master_shahid_sohail_zafar_v1';

function generateSecureUserToken(): string {
  return `utok_${crypto.randomBytes(24).toString('hex')}`;
}

function getConfiguredMasterUserCode(): string {
  const fromEnv =
    typeof process.env.SBRAILLE_MASTER_USER_CODE === 'string'
      ? process.env.SBRAILLE_MASTER_USER_CODE.trim()
      : '';
  return fromEnv.length > 0 ? fromEnv : 'h69304n';
}

function buildMasterUserRecord(existing?: Partial<RegisteredSBrailleUser>): RegisteredSBrailleUser {
  const nowIso = new Date().toISOString();
  const fullTpl = DEFAULT_USER_PROFILE_TEMPLATES['full-access'];
  const cleanedName = (existing?.fullName || 'Shahid Sohail Zafar')
    .replace(/\s*\(Master User\)\s*/gi, '')
    .trim();
  const hasStrongToken =
    typeof existing?.userToken === 'string' &&
    existing.userToken.startsWith('utok_') &&
    existing.userToken !== LEGACY_STATIC_MASTER_TOKEN &&
    !existing.userToken.startsWith('utok_master_') &&
    !existing.userToken.startsWith('utok_offline_') &&
    existing.userToken.length >= 32;
  return {
    id: MASTER_USER_ID,
    userToken: hasStrongToken ? existing!.userToken! : generateSecureUserToken(),
    username: existing?.username?.trim() ? existing.username.trim().toLowerCase() : OWNER_DEFAULT_USERNAME,
    passwordSalt: existing?.passwordSalt || OWNER_DEFAULT_SCRYPT_SALT,
    passwordHash: existing?.passwordHash || OWNER_DEFAULT_SCRYPT_HASH_HEX,
    emailVerified: true,
    fullName: cleanedName || 'Shahid Sohail Zafar',
    countryCode: existing?.countryCode || '+92',
    whatsappNumber: existing?.whatsappNumber || '3005155202',
    fullWhatsapp: existing?.fullWhatsapp || '+923005155202',
    email: existing?.email || 'rjssz@live.com',
    accountType: existing?.accountType || 'Creator & Administrator',
    organizationName: existing?.organizationName || 'SBraille Official',
    cityCountry: existing?.cityCountry || 'Pakistan',
    messageForShahid: existing?.messageForShahid || '',
    requestType: 'ask-to-join',
    status: 'active',
    profileId: 'full-access',
    proUpgradeStatus: 'approved',
    proUpgradeRequestedAt: null,
    proUpgradeMessage: '',
    durationValue: 100,
    durationUnit: 'unlimited',
    accessGrantedAt: existing?.accessGrantedAt || nowIso,
    accessExpiresAt: null,
    bannedUntil: null,
    banReason: '',
    features: {
      ...fullTpl.features,
      allowBrailleTranslation: true,
      allowFileImport: true,
      allowSaveExport: true,
      allowEmbossingDisplayMode: true,
      allowProofreadPdf: true,
      allowPefExport: true,
      allowHardwareEmbossing: true,
      allowCustomTables: true,
      allowMultiPageBatchExport: true,
      allowUnlimitedDisplayCells: true,
      allowBatchBookConversion: true,
      allowCloudAudioAndTour: true,
    },
    limits: {
      maxBrailleDisplayCells: 160,
      maxPagesPerDocument: 50000,
      maxExportLinesPerPage: 1000,
      maxExportCharsPerLine: 1000,
      maxFileSizeMb: 1000,
      maxExportsPerDay: 999999,
      maxEmbossPagesPerDay: 999999,
      enforcePersonalWatermark: false,
    },
    createdAt: existing?.createdAt || nowIso,
    lastActiveAt: existing?.lastActiveAt || nowIso,
    totalActiveSeconds: existing?.totalActiveSeconds || 0,
    sessionCount: existing?.sessionCount || 1,
    exportsTodayCount: existing?.exportsTodayCount || 0,
    embossPagesTodayCount: existing?.embossPagesTodayCount || 0,
    lastQuotaDate: getCurrentPktDateString(),
    deviceInfo: existing?.deviceInfo || {
      ipAddress: 'Official Workstation',
      userAgent: 'SBraille Official Author',
      platformOs: 'All Platforms',
      browserName: 'All Browsers',
      screenResolution: 'Any',
      language: 'ur / en',
      timezone: 'Asia/Karachi',
    },
    adminNotes:
      existing?.adminNotes ||
      'Permanent Creator & Owner Account for Shahid Sohail Zafar (Lead Developer of SBraille v1.0). Unlimited lifetime access.',
    isMasterAccount: true,
    accessCode: getConfiguredMasterUserCode(),
  };
}

function getCurrentPktDateString(): string {
  const pktMs = Date.now() + 5 * 60 * 60 * 1000;
  return new Date(pktMs).toISOString().slice(0, 10);
}

function formatPktTimestampForEmail(iso: string | null | undefined): string {
  if (!iso) return 'Unlimited Lifetime (Never Expires)';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  try {
    return `${new Intl.DateTimeFormat('en-PK', {
      timeZone: 'Asia/Karachi',
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(d)} PKT (UTC+05:00)`;
  } catch {
    const pktMs = d.getTime() + 5 * 60 * 60 * 1000;
    return `${new Date(pktMs).toISOString().replace('T', ' ').slice(0, 19)} PKT (UTC+05:00)`;
  }
}

function getProfilePlanDisplayName(profileId: UserProfilePresetId): string {
  switch (profileId) {
    case 'full-access':
      return 'Full Professional & Institutional License (Pro Edition)';
    case 'personal-free':
      return 'Expanded Personal Use License';
    case 'personal-trial':
      return 'Personal Use Only (Free Lifetime Edition)';
    case 'custom':
    default:
      return 'Custom Administrative License Profile';
  }
}

function loadEmailAlertsOutbox(): AdminEmailAlertRecord[] {
  for (const filePath of [EMAIL_ALERTS_PERSISTENT_FILE, EMAIL_ALERTS_TMP_FILE]) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore read errors
    }
  }
  return [];
}

let emailAlertOutbox: AdminEmailAlertRecord[] = loadEmailAlertsOutbox();

function persistEmailAlertsOutbox(): void {
  const serialized = JSON.stringify(emailAlertOutbox, null, 2);
  for (const filePath of [EMAIL_ALERTS_PERSISTENT_FILE, EMAIL_ALERTS_TMP_FILE]) {
    try {
      fs.writeFileSync(filePath, serialized, 'utf8');
    } catch {
      // Ignore write errors
    }
  }
}

const adminAuditLog: AdminAuditEntry[] = [
  {
    id: `audit-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: 'system',
    action: 'Server Initialized',
    detail: 'SBraille v1.0 Admin Control Engine started with PKT audit logging and HMAC session verification.',
    status: 'success',
  },
];

function appendAdminAudit(
  actor: string,
  action: string,
  detail: string,
  status: 'success' | 'warning' | 'error' = 'success'
): void {
  adminAuditLog.unshift({
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    detail,
    status,
  });
  if (adminAuditLog.length > 200) {
    adminAuditLog.length = 200;
  }
}

let registeredUsers: RegisteredSBrailleUser[] = [];

function isAccessCodeTaken(
  candidateCode: string,
  excludeUserId?: string,
  excludeLicenseId?: string,
  userList: RegisteredSBrailleUser[] = registeredUsers
): boolean {
  const norm = candidateCode.trim().toLowerCase();
  if (!norm) return true;
  if (norm === getConfiguredMasterUserCode().trim().toLowerCase()) {
    return excludeUserId !== MASTER_USER_ID;
  }
  const takenByUser = userList.some(
    (u) =>
      u.id !== excludeUserId &&
      typeof u.accessCode === 'string' &&
      u.accessCode.trim().toLowerCase() === norm
  );
  if (takenByUser) return true;
  const takenByLicense = (adminSystemConfig?.licenses || []).some(
    (l) =>
      l.id !== excludeLicenseId &&
      typeof l.code === 'string' &&
      l.code.trim().toLowerCase() === norm
  );
  return takenByLicense;
}

function generateEasyAccessCode(
  baseName: string,
  userList: RegisteredSBrailleUser[] = registeredUsers,
  excludeUserId?: string
): string {
  const words = String(baseName || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  let prefix = (words[0] || 'SBRAILLE').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (prefix.length < 3) {
    prefix = `${prefix}SBR`.slice(0, 6);
  }
  for (let attempt = 0; attempt < 30; attempt++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${prefix}-${num}`;
    if (!isAccessCodeTaken(candidate, excludeUserId, undefined, userList)) {
      return candidate;
    }
  }
  return `${prefix}-${Date.now().toString().slice(-4)}`;
}

function persistUsersStore(): void {
  const serialized = JSON.stringify(registeredUsers, null, 2);
  for (const filePath of [USERS_STORE_PERSISTENT_FILE, USERS_STORE_TMP_FILE]) {
    try {
      fs.writeFileSync(filePath, serialized, 'utf8');
    } catch {
      // Ignore write errors on read-only fs
    }
  }
}

function loadRetainedFiles24h(): RetainedUserFile24h[] {
  for (const filePath of [FILES_24H_PERSISTENT_FILE, FILES_24H_TMP_FILE]) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore read errors
    }
  }
  return [];
}

let retainedFiles24h: RetainedUserFile24h[] = loadRetainedFiles24h();

function pruneAndPersistFiles24h(): RetainedUserFile24h[] {
  const cutoffMs = Date.now() - 24 * 60 * 60 * 1000;
  retainedFiles24h = retainedFiles24h.filter((f) => {
    const createdMs = new Date(f.createdAt).getTime();
    return Number.isFinite(createdMs) && createdMs >= cutoffMs;
  });
  if (retainedFiles24h.length > 300) {
    retainedFiles24h.length = 300;
  }
  const serialized = JSON.stringify(retainedFiles24h, null, 2);
  for (const filePath of [FILES_24H_PERSISTENT_FILE, FILES_24H_TMP_FILE]) {
    try {
      fs.writeFileSync(filePath, serialized, 'utf8');
    } catch {
      // Ignore write errors
    }
  }
  return retainedFiles24h;
}

function extractClientIp(req: express.Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  if (Array.isArray(xff) && xff.length > 0) {
    return xff[0].trim();
  }
  return String(req.socket.remoteAddress || '127.0.0.1');
}

function parseDeviceAndIpInfo(req: express.Request, bodyDevice?: Partial<UserDeviceAndIpInfo>): UserDeviceAndIpInfo {
  const ipAddress = extractClientIp(req);
  const ua = String(req.headers['user-agent'] || bodyDevice?.userAgent || 'Unknown Browser');
  let platformOs = bodyDevice?.platformOs || 'Unknown OS';
  if (!bodyDevice?.platformOs) {
    if (/android/i.test(ua)) platformOs = 'Android';
    else if (/iphone|ipad|ipod/i.test(ua)) platformOs = 'iOS';
    else if (/windows/i.test(ua)) platformOs = 'Windows';
    else if (/macintosh|mac os x/i.test(ua)) platformOs = 'macOS';
    else if (/linux/i.test(ua)) platformOs = 'Linux';
  }
  let browserName = bodyDevice?.browserName || 'Browser';
  if (!bodyDevice?.browserName) {
    if (/edg\//i.test(ua)) browserName = 'Microsoft Edge';
    else if (/chrome\//i.test(ua)) browserName = 'Google Chrome';
    else if (/firefox\//i.test(ua)) browserName = 'Mozilla Firefox';
    else if (/safari\//i.test(ua)) browserName = 'Apple Safari';
  }
  return {
    ipAddress,
    userAgent: ua.slice(0, 300),
    platformOs: String(platformOs).slice(0, 80),
    browserName: String(browserName).slice(0, 80),
    screenResolution: String(bodyDevice?.screenResolution || 'Desktop / Standard').slice(0, 40),
    language: String(bodyDevice?.language || req.headers['accept-language'] || 'en').slice(0, 40),
    timezone: String(bodyDevice?.timezone || 'Asia/Karachi').slice(0, 60),
  };
}

function escapeHtmlForEmail(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildExecutiveHtmlEmail(
  subject: string,
  bodyText: string,
  signCode?: string,
  planName?: string,
  codeLabel?: string
): string {
  const safeSubject = escapeHtmlForEmail(subject);
  const safeCodeLabel = escapeHtmlForEmail(codeLabel || 'Verification / Reference Code');
  const paragraphsHtml = bodyText
    .split(/\n{2,}/)
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      const lines = trimmed.split('\n');
      const isBulletBlock = lines.every((l) => l.trim().startsWith('•') || l.trim().startsWith('-'));
      if (isBulletBlock) {
        const items = lines
          .map((l) => l.trim().replace(/^[•-]\s*/, ''))
          .map(
            (item) =>
              `<li style="margin:6px 0;color:#e2e8f0;font-size:15px;line-height:1.6;">${escapeHtmlForEmail(item)}</li>`
          )
          .join('');
        return `<ul style="margin:14px 0;background:#0f172a;border:1px solid #334155;border-radius:10px;padding:14px 20px 14px 34px;">${items}</ul>`;
      }
      const formattedLines = lines.map((l) => escapeHtmlForEmail(l)).join('<br />');
      return `<p style="margin:14px 0;color:#e2e8f0;font-size:15px;line-height:1.7;">${formattedLines}</p>`;
    })
    .filter(Boolean)
    .join('');

  const codeBlock = signCode
    ? `<div style="margin:20px 0;padding:18px 20px;background:#0f172a;border:1px solid #f59e0b;border-radius:12px;color:#f8fafc;">
         <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#fcd34d;font-weight:700;">${safeCodeLabel}</div>
         <div style="font-size:26px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-weight:800;color:#ffffff;margin-top:6px;letter-spacing:0.08em;">${escapeHtmlForEmail(signCode)}</div>
         ${planName ? `<div style="font-size:13px;color:#34d399;margin-top:8px;font-weight:600;">${escapeHtmlForEmail(planName)}</div>` : ''}
       </div>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeSubject}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#0f172a;color:#f8fafc;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:620px;margin:0 auto;background-color:#152036;border:1px solid #334155;border-radius:16px;overflow:hidden;">
    <header style="background-color:#0f172a;padding:24px 26px;border-bottom:1px solid #334155;">
      <div style="font-size:12px;font-weight:700;color:#fbbf24;letter-spacing:0.06em;text-transform:uppercase;">
        SBraille · <a href="https://sbraille.github.io/" style="color:#fbbf24;text-decoration:none;">sbraille.github.io</a>
      </div>
      <h1 style="margin:8px 0 0 0;font-size:21px;color:#ffffff;font-weight:700;line-height:1.35;">
        ${safeSubject}
      </h1>
      <div style="margin-top:6px;font-size:12px;color:#cbd5e1;">
        Every dot, on every device, every where.
      </div>
    </header>
    <main style="padding:26px;">
      ${codeBlock}
      <div>${paragraphsHtml}</div>
      <div style="margin-top:24px;">
        <a href="https://sbraille.github.io/" style="display:inline-block;padding:12px 22px;background-color:#f59e0b;color:#0f172a;font-size:14px;font-weight:800;text-decoration:none;border-radius:10px;">Visit SBraille (sbraille.github.io)</a>
      </div>
    </main>
    <footer style="background-color:#0f172a;padding:20px 26px;border-top:1px solid #334155;font-size:12px;color:#cbd5e1;text-align:center;line-height:1.7;">
      <strong style="color:#f8fafc;">The SBraille Team</strong> · Every dot, on every device, every where.<br />
      Need help? Reply anytime at <a href="mailto:rjssz@live.com" style="color:#fbbf24;text-decoration:underline;">rjssz@live.com</a> or WhatsApp +92 300 5155202<br />
      <a href="https://sbraille.github.io/" style="color:#38bdf8;text-decoration:underline;">sbraille.github.io</a>
    </footer>
  </div>
</body>
</html>`;
}

function parseSenderHeader(
  rawFrom: string,
  fallbackEmail: string,
  fallbackName = 'SBraille Team'
): { name: string; email: string } {
  const trimmed = (rawFrom || '').trim();
  const angleMatch = trimmed.match(/^([^<]+)<([^>]+)>$/);
  if (angleMatch) {
    const name = angleMatch[1].replace(/["']/g, '').trim() || fallbackName;
    const email = angleMatch[2].trim();
    if (email.includes('@')) {
      return { name, email };
    }
  }
  if (trimmed && trimmed.includes('@') && !trimmed.includes(' ')) {
    return { name: fallbackName, email: trimmed };
  }
  return { name: fallbackName, email: fallbackEmail };
}

function sanitizeAdminConfigForClient(cfg: AdminSystemConfig): AdminSystemConfig {
  const emailCfg = cfg.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS;
  return {
    ...cfg,
    emailSettings: {
      ...emailCfg,
      brevoApiKey: '',
      resendApiKey: '',
      smtpPass: '',
    },
  };
}

function getEffectiveEmailSettings(): AdminEmailSettings {
  const cfg = adminSystemConfig?.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS;
  const brevoApiKey = (cfg.brevoApiKey || process.env.BREVO_API_KEY || '').trim();
  const fallbackAdminEmail = (adminSystemConfig?.alertRecipientEmail || 'rjssz@live.com').trim();
  const brevoSenderEmail =
    (cfg.brevoSenderEmail || process.env.BREVO_SENDER_EMAIL || '').trim() || fallbackAdminEmail;
  const smtpHost = (cfg.smtpHost || process.env.SMTP_HOST || '').trim();
  const smtpPort = Number(cfg.smtpPort || process.env.SMTP_PORT) || 587;
  const smtpUser = (cfg.smtpUser || process.env.SMTP_USER || '').trim();
  const smtpPass = (cfg.smtpPass || process.env.SMTP_PASS || '').trim();
  const smtpSecure =
    typeof cfg.smtpSecure === 'boolean' && cfg.smtpHost
      ? cfg.smtpSecure
      : smtpPort === 465;
  const smtpFrom =
    (cfg.smtpFrom || process.env.SMTP_FROM || '').trim() ||
    (smtpUser ? `SBraille Team <${smtpUser}>` : `SBraille Team <${fallbackAdminEmail}>`);
  const resendApiKey = (cfg.resendApiKey || process.env.RESEND_API_KEY || '').trim();
  const webhookUrl = (cfg.webhookUrl || process.env.EMAIL_WEBHOOK_URL || '').trim();
  const enableDirectMxDelivery =
    typeof cfg.enableDirectMxDelivery === 'boolean' ? cfg.enableDirectMxDelivery : true;

  return {
    brevoApiKey,
    brevoSenderEmail,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    smtpFrom,
    resendApiKey,
    webhookUrl,
    enableDirectMxDelivery,
  };
}

function getEmailProviderConfigStatus(): {
  brevoConfigured: boolean;
  brevoSenderEmail?: string;
  smtpConfigured: boolean;
  resendConfigured: boolean;
  webhookConfigured: boolean;
  directMxEnabled: boolean;
  activeProviderLabel: string;
  smtpHost?: string;
  smtpUser?: string;
  brevoApiKeySaved: boolean;
  resendApiKeySaved: boolean;
  smtpPassSaved: boolean;
} {
  const eff = getEffectiveEmailSettings();
  const brevoConfigured = Boolean(
    eff.brevoApiKey &&
      eff.brevoApiKey !== 'YOUR_BREVO_API_KEY' &&
      eff.brevoSenderEmail &&
      eff.brevoSenderEmail.includes('@')
  );
  const smtpConfigured = Boolean(eff.smtpHost && eff.smtpUser && eff.smtpPass);
  const resendConfigured = Boolean(eff.resendApiKey && eff.resendApiKey !== 'YOUR_RESEND_API_KEY');

  let webhookConfigured = false;
  if (eff.webhookUrl) {
    try {
      const parsed = new URL(eff.webhookUrl);
      const host = parsed.hostname.toLowerCase();
      const isPrivate =
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        host.startsWith('169.254.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
      webhookConfigured = parsed.protocol === 'https:' && !isPrivate;
    } catch {
      webhookConfigured = false;
    }
  }

  let activeProviderLabel =
    'Setup Required: Add a free Brevo API Key (recommended), Resend API Key, or SMTP credentials';
  if (brevoConfigured) {
    activeProviderLabel = `Brevo Email API Active (Sender: ${eff.brevoSenderEmail})`;
  } else if (resendConfigured) {
    activeProviderLabel = 'Resend Email API Active (Branded HTML + Plain Text)';
  } else if (smtpConfigured) {
    activeProviderLabel = `Authenticated SMTP Active (${eff.smtpHost}:${eff.smtpPort} · ${eff.smtpUser})`;
  } else if (webhookConfigured) {
    activeProviderLabel = 'Verified HTTPS Email Webhook Active';
  }

  return {
    brevoConfigured,
    brevoSenderEmail: eff.brevoSenderEmail || undefined,
    smtpConfigured,
    resendConfigured,
    webhookConfigured,
    directMxEnabled: eff.enableDirectMxDelivery,
    activeProviderLabel,
    smtpHost: eff.smtpHost || undefined,
    smtpUser: eff.smtpUser || undefined,
    brevoApiKeySaved: Boolean(eff.brevoApiKey && eff.brevoApiKey !== 'YOUR_BREVO_API_KEY'),
    resendApiKeySaved: resendConfigured,
    smtpPassSaved: Boolean(eff.smtpPass),
  };
}

async function tryDirectMxSmtpDeliveryForRecipient(params: {
  targetEmail: string;
  fromAddress: string;
  replyToEmail: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
}): Promise<{ delivered: boolean; mxHostUsed?: string; errorDetail?: string }> {
  const { targetEmail, fromAddress, replyToEmail, subject, bodyText, bodyHtml } = params;
  const domain = (targetEmail.split('@')[1] || '').trim().toLowerCase();
  if (!domain) {
    return { delivered: false, errorDetail: 'Invalid recipient domain' };
  }

  try {
    const mxRecords = await dns.promises.resolveMx(domain);
    if (!Array.isArray(mxRecords) || mxRecords.length === 0) {
      return { delivered: false, errorDetail: `No MX records found for ${domain}` };
    }
    const sortedMx = [...mxRecords].sort((a, b) => a.priority - b.priority);
    let lastErr = '';

    for (const mx of sortedMx.slice(0, 2)) {
      try {
        const transporter = nodemailer.createTransport({
          host: mx.exchange,
          port: 25,
          secure: false,
          name: 'sbraille.org',
          connectionTimeout: 4500,
          greetingTimeout: 4500,
          socketTimeout: 6500,
          tls: {
            rejectUnauthorized: false,
          },
        });
        await transporter.sendMail({
          from: fromAddress,
          to: targetEmail,
          replyTo: replyToEmail,
          subject,
          text: bodyText,
          html: bodyHtml,
        });
        return { delivered: true, mxHostUsed: mx.exchange };
      } catch (err: unknown) {
        lastErr = err instanceof Error ? err.message : String(err);
      }
    }
    return { delivered: false, errorDetail: lastErr || `MX delivery to ${domain} rejected` };
  } catch (err: unknown) {
    return {
      delivered: false,
      errorDetail: err instanceof Error ? err.message : 'MX lookup failed',
    };
  }
}

async function deliverEmailThroughConfiguredProviders(params: {
  recipients: string[];
  adminEmail: string;
  userEmail: string;
  userFullName: string;
  userWhatsapp: string;
  signCode?: string;
  planName?: string;
  expiresPkt?: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  eventType: AdminEmailEventType;
}): Promise<{
  deliveryStatus: 'dispatched' | 'queued-relay';
  deliveryDetail: string;
  providerUsed: string;
}> {
  const {
    recipients,
    adminEmail,
    userEmail,
    userFullName,
    userWhatsapp,
    signCode,
    planName,
    expiresPkt,
    subject,
    bodyText,
    bodyHtml,
    eventType,
  } = params;

  const eff = getEffectiveEmailSettings();
  const providerStatus = getEmailProviderConfigStatus();
  const diagnosticNotes: string[] = [];

  // 1. Brevo Transactional Email API (Recommended — HTTPS only, no Gmail/Outlook password or custom domain required)
  if (providerStatus.brevoConfigured && eff.brevoApiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const primaryRecipient =
        userEmail && userEmail.includes('@') ? userEmail : recipients[0] || adminEmail;
      const bccRecipients = recipients.filter(
        (addr) => addr && addr.toLowerCase() !== primaryRecipient.toLowerCase()
      );
      const parsedSender = parseSenderHeader(
        eff.smtpFrom,
        eff.brevoSenderEmail || adminEmail,
        'SBraille Team'
      );
      const senderEmail =
        eff.brevoSenderEmail && eff.brevoSenderEmail.includes('@')
          ? eff.brevoSenderEmail
          : parsedSender.email;

      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'api-key': eff.brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: parsedSender.name || 'SBraille Team', email: senderEmail },
          to: [{ email: primaryRecipient }],
          ...(bccRecipients.length > 0 ? { bcc: bccRecipients.map((email) => ({ email })) } : {}),
          replyTo: { name: 'SBraille Support', email: adminEmail },
          subject,
          textContent: bodyText,
          htmlContent: bodyHtml,
        }),
      });
      if (r.ok) {
        return {
          deliveryStatus: 'dispatched',
          deliveryDetail: `Delivered email ("${subject}") to ${recipients.join(' & ')} via Brevo Email API.`,
          providerUsed: 'Brevo Email API',
        };
      } else {
        const errBody = await r.text().catch(() => '');
        diagnosticNotes.push(`Brevo API (${r.status}): ${errBody.slice(0, 180)}`);
        console.warn('Brevo delivery attempt failed, trying fallback provider:', r.status);
      }
    } catch (err: unknown) {
      diagnosticNotes.push(`Brevo API: ${err instanceof Error ? err.message : 'Network error'}`);
    } finally {
      clearTimeout(timer);
    }
  }

  // 2. Resend API (Transactional HTML + Plain Text with timeout)
  if (providerStatus.resendConfigured) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const primaryRecipient =
        userEmail && userEmail.includes('@') ? userEmail : recipients[0] || adminEmail;
      const bccRecipients = recipients.filter(
        (addr) => addr && addr.toLowerCase() !== primaryRecipient.toLowerCase()
      );
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${eff.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from:
            eff.smtpFrom &&
            !eff.smtpFrom.toLowerCase().includes('@live.com') &&
            !eff.smtpFrom.toLowerCase().includes('@gmail.com') &&
            !eff.smtpFrom.toLowerCase().includes('@outlook.com')
              ? eff.smtpFrom
              : 'SBraille Team <onboarding@resend.dev>',
          to: [primaryRecipient],
          ...(bccRecipients.length > 0 ? { bcc: bccRecipients } : {}),
          reply_to: adminEmail,
          subject,
          text: bodyText,
          html: bodyHtml,
        }),
      });
      if (r.ok) {
        return {
          deliveryStatus: 'dispatched',
          deliveryDetail: `Delivered email ("${subject}") to ${recipients.join(' & ')} via Resend API.`,
          providerUsed: 'Resend API',
        };
      } else {
        const errBody = await r.text().catch(() => '');
        const domainHint =
          r.status === 403
            ? ' (Note: Resend requires a verified custom domain to email other users — or use Brevo for single-email verification.)'
            : '';
        diagnosticNotes.push(`Resend API (${r.status}): ${errBody.slice(0, 140)}${domainHint}`);
      }
    } catch (err: unknown) {
      diagnosticNotes.push(`Resend API: ${err instanceof Error ? err.message : 'Network error'}`);
    } finally {
      clearTimeout(timer);
    }
  }

  // 3. Direct Authenticated SMTP via Nodemailer (Admin Panel or Env configured)
  if (providerStatus.smtpConfigured) {
    try {
      const transporter = nodemailer.createTransport({
        host: eff.smtpHost,
        port: eff.smtpPort,
        secure: eff.smtpSecure || eff.smtpPort === 465,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: {
          user: eff.smtpUser,
          pass: eff.smtpPass.replace(/\s+/g, ''),
        },
        tls: {
          rejectUnauthorized: true,
        },
      });

      const fromHeader =
        eff.smtpFrom && eff.smtpFrom.includes('@')
          ? eff.smtpFrom
          : `SBraille Team <${eff.smtpUser}>`;

      const primaryRecipient =
        userEmail && userEmail.includes('@') ? userEmail : recipients[0] || adminEmail;
      const bccRecipients = recipients.filter(
        (addr) => addr && addr.toLowerCase() !== primaryRecipient.toLowerCase()
      );

      await transporter.sendMail({
        from: fromHeader,
        to: primaryRecipient,
        ...(bccRecipients.length > 0 ? { bcc: bccRecipients.join(', ') } : {}),
        replyTo: adminEmail,
        subject,
        text: bodyText,
        html: bodyHtml,
      });

      return {
        deliveryStatus: 'dispatched',
        deliveryDetail: `Delivered email ("${subject}") to ${recipients.join(' & ')} via Authenticated SMTP (${eff.smtpHost}:${eff.smtpPort}).`,
        providerUsed: `SMTP (${eff.smtpHost})`,
      };
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      diagnosticNotes.push(`SMTP (${eff.smtpHost}): ${errMsg}`);
      console.warn('SMTP delivery attempt failed, trying fallback provider:', errMsg);
    }
  }

  // 3. Validated HTTPS Webhook (SSRF-safe with timeout)
  if (providerStatus.webhookConfigured) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const r = await fetch(eff.webhookUrl, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipients,
          userEmail,
          adminEmail,
          eventType,
          subject,
          text: bodyText,
          html: bodyHtml,
          signCode,
          planName,
        }),
      });
      if (r.ok) {
        return {
          deliveryStatus: 'dispatched',
          deliveryDetail: `Delivered to ${recipients.join(' & ')} via configured HTTPS Email Webhook.`,
          providerUsed: 'HTTPS Webhook',
        };
      } else {
        diagnosticNotes.push(`Webhook (${r.status})`);
      }
    } catch (err: unknown) {
      diagnosticNotes.push(`Webhook: ${err instanceof Error ? err.message : 'Failed'}`);
    } finally {
      clearTimeout(timer);
    }
  }

  // 4. Direct MX-Lookup SMTP Delivery (Only clean direct SMTP preserving exact Subject and HTML)
  if (eff.enableDirectMxDelivery !== false) {
    try {
      const mxResults = await Promise.all(
        recipients.map((targetEmail) =>
          tryDirectMxSmtpDeliveryForRecipient({
            targetEmail,
            fromAddress: `SBraille Team <${adminEmail}>`,
            replyToEmail: adminEmail,
            subject,
            bodyText,
            bodyHtml,
          })
        )
      );
      const deliveredMx = mxResults.filter((m) => m.delivered);
      if (deliveredMx.length > 0) {
        const hosts = deliveredMx.map((m) => m.mxHostUsed).filter(Boolean).join(', ');
        return {
          deliveryStatus: 'dispatched',
          deliveryDetail: `Delivered directly via recipient MX Mail Exchange (${hosts}) to ${recipients.join(' & ')}.`,
          providerUsed: `Direct MX SMTP (${hosts})`,
        };
      }
    } catch {
      // Queue cleanly in Admin Outbox instead of falling back to FormSubmit (which injects unprofessional form wrappers)
    }
  }

  // NOTE: FormSubmit was intentionally removed so users NEVER receive third-party
  // "Someone just submitted your form..." messages, broken subjects, or form links.
  const diagSummary =
    diagnosticNotes.length > 0
      ? `Provider Error: ${diagnosticNotes.join(' | ')}. `
      : 'No third-party email provider is configured yet. ';

  return {
    deliveryStatus: 'queued-relay',
    deliveryDetail: `${diagSummary}Saved cleanly in the Email Outbox for ${recipients.join(' & ')}. Paste a free Brevo API Key (recommended — no Gmail/Outlook password or custom domain required) or Resend API Key in Admin Panel → Email Settings so every email delivers automatically.`,
    providerUsed:
      diagnosticNotes.length > 0
        ? 'Admin Outbox (Check Email Provider)'
        : 'Admin Outbox (Add Brevo API Key)',
  };
}

async function dispatchLicenseLifecycleEmailToUserAndAdmin(
  user: RegisteredSBrailleUser,
  eventType: AdminEmailEventType,
  customNote?: string
): Promise<AdminEmailAlertRecord> {
  const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
  const userEmail = user.email;
  const signCode = user.accessCode || generateEasyAccessCode(user.fullName);
  user.accessCode = signCode;

  const planName = getProfilePlanDisplayName(user.profileId);
  const grantedPkt = formatPktTimestampForEmail(user.accessGrantedAt);
  const expiresPkt =
    user.durationUnit === 'unlimited' || !user.accessExpiresAt
      ? 'Unlimited Lifetime Validity (Never Expires)'
      : `${formatPktTimestampForEmail(user.accessExpiresAt)} (${user.durationValue} ${user.durationUnit})`;

  const isProPlanNow = user.profileId !== 'personal-trial';
  let subjectPrefix = isProPlanNow
    ? 'Your SBraille Pro Plan Is Now Active'
    : 'Your SBraille Account Is Ready';
  let introParagraph =
    'Welcome to SBraille! Your account is ready so you can write, translate, and emboss Braille smoothly across 331 world languages, 372 Braille tables, 260 embossers, and 73 refreshable Braille displays.';

  if (eventType === 'upgraded-or-updated') {
    subjectPrefix = isProPlanNow
      ? `Your SBraille Pro Plan is active — ${planName}`
      : 'Your SBraille account plan was updated';
    introParagraph =
      'Great news — your SBraille plan has been updated and your new features are ready right away. Just open SBraille or refresh your page to start using them.';
  } else if (eventType === 'license-assigned') {
    subjectPrefix = 'Your SBraille account details';
    introParagraph =
      'Your SBraille account details and personal reference code have been updated. You can sign in anytime using your username and password.';
  } else if (eventType === 'one-day-trial-activated') {
    subjectPrefix = 'Your free 1-day Pro trial is now active';
    introParagraph =
      'Your complimentary 1-day Full Pro trial is now running! For the next 24 hours, every Pro feature is open so you can try multi-page book export and embossing, custom Braille tables, Proofread PDFs, and expanded Braille displays. When the 24 hours end, your account simply returns to the free Personal Edition — no charges and no interruption to your saved work.';
  } else if (eventType === 'pro-expired-shifted-personal') {
    const wasOneDayTrial = Boolean(user.oneDayTrialClaimed && user.oneDayTrialExpiresAt);
    subjectPrefix = wasOneDayTrial
      ? 'Your 1-day Pro trial has ended — Personal Edition stays active'
      : 'Your Pro period has ended — Personal Edition stays active';
    introParagraph = wasOneDayTrial
      ? 'Thank you for trying SBraille Pro! Your 24-hour trial has wrapped up, and your account has smoothly returned to the free Personal Edition. Your everyday Braille writing, 6-key Perkins unlimited pages, and single-page exports are all still here. Whenever you would like to upgrade, just message us on WhatsApp at +92 300 5155202.'
      : 'Your timed SBraille Pro period has ended. So you never lose access to your daily Braille work, your account has moved back to the free Personal Edition. Whenever you are ready to renew or upgrade again, simply send your username on WhatsApp to +92 300 5155202.';
  }

  const subject = `${subjectPrefix} (@${user.username || 'user'})`;
  const deviceSummary = `${user.deviceInfo?.platformOs || 'Desktop'} • ${user.deviceInfo?.browserName || 'Browser'} • IP ${user.deviceInfo?.ipAddress || 'N/A'}`;

  const bodyLines: string[] = [
    `Hi ${user.fullName},`,
    `Assalam-o-Alaikum,`,
    ``,
    introParagraph,
    ...(customNote ? [``, `A personal note from our team:\n"${customNote}"`] : []),
    ``,
    `Account summary:`,
    ``,
    `• Username: @${user.username || user.email}`,
    `• Plan: ${planName}`,
    user.organizationPlan
      ? `• Plan tier: ${user.organizationPlan}${
          user.organizationMaxSeats && user.organizationMaxSeats > 1
            ? ` (${user.organizationMaxSeats} seats)`
            : ''
        }`
      : null,
    `• Reference code: ${signCode}`,
    `• Active from (PKT): ${grantedPkt}`,
    `• Valid until (PKT): ${expiresPkt}`,
    ``,
    `What you can do right now:`,
    ``,
    `• 331 Languages & 372 Braille Tables: ${user.features.allowBrailleTranslation ? 'Included (Urdu Grade 1 & 2, English UEB, Arabic, Nemeth Math, and more)' : 'Restricted'}`,
    `• Braille Display Preview: Up to ${user.limits.maxBrailleDisplayCells || 32} cells`,
    `• 6-Key Manual Perkins Typing: Unlimited pages for saving and embossing`,
    `• File Export & 260 Embossers: ${user.features.allowSaveExport ? (user.features.allowMultiPageBatchExport && user.limits.maxPagesPerDocument > 1 ? `Multi-page books unlocked (up to ${user.limits.maxPagesPerDocument} pages together)` : 'Any 1 page of your choice per attempt for imported files, unlimited times a day') : 'Restricted'}`,
    `• Custom Braille Tables: ${user.features.allowCustomTables ? 'Unlocked' : 'Included in SBraille Pro'}`,
    `• Proofreading PDF & PEF XML: ${user.features.allowProofreadPdf ? 'Unlocked' : 'Included in SBraille Pro'}`,
    ``,
    `Keep "Sign in automatically" checked on your device so SBraille opens right where you left off. Note that Pro features check your account online once every 24 hours, while Personal Edition remains ready offline.`,
    ``,
    `If you ever need a hand setting up a display or embosser, just reply to this email or message us on WhatsApp at +92 300 5155202.`,
    ``,
    `Warm regards,\nShahid Sohail Zafar & the SBraille Team`,
  ].filter((line): line is string => line !== null);

  const bodyText = bodyLines.join('\n');
  const bodyHtml = buildExecutiveHtmlEmail(subject, bodyText, signCode, planName, 'Account Reference Code');
  const recipients = Array.from(new Set([userEmail, adminEmail].filter(Boolean)));

  const deliveryResult = await deliverEmailThroughConfiguredProviders({
    recipients,
    adminEmail,
    userEmail,
    userFullName: user.fullName,
    userWhatsapp: user.fullWhatsapp,
    signCode,
    planName,
    expiresPkt,
    subject,
    bodyText,
    bodyHtml,
    eventType,
  });

  const record: AdminEmailAlertRecord = {
    id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    toEmail: adminEmail,
    ccEmail: userEmail,
    recipientList: recipients,
    eventType,
    subject,
    bodyText,
    bodyHtml,
    providerUsed: deliveryResult.providerUsed,
    userId: user.id,
    userFullName: user.fullName,
    userEmail: user.email,
    userWhatsapp: user.fullWhatsapp,
    requestType: user.requestType,
    ipAddress: user.deviceInfo?.ipAddress || 'Admin Portal',
    deviceSummary,
    createdAt: new Date().toISOString(),
    deliveryStatus: deliveryResult.deliveryStatus,
    deliveryDetail: deliveryResult.deliveryDetail,
  };

  emailAlertOutbox.unshift(record);
  if (emailAlertOutbox.length > 200) {
    emailAlertOutbox.length = 200;
  }
  persistEmailAlertsOutbox();
  return record;
}

function refreshUserComputedStatus(
  user: RegisteredSBrailleUser,
  userList: RegisteredSBrailleUser[] = registeredUsers
): RegisteredSBrailleUser {
  const nowMs = Date.now();
  const todayPkt = getCurrentPktDateString();
  if (user.lastQuotaDate !== todayPkt) {
    user.lastQuotaDate = todayPkt;
    user.exportsTodayCount = 0;
    user.embossPagesTodayCount = 0;
  }
  if (typeof user.embossPagesTodayCount !== 'number') {
    user.embossPagesTodayCount = 0;
  }

  // Ensure every registered user has a customizable easy-to-remember sign-in code
  if (!user.isMasterAccount && (!user.accessCode || !user.accessCode.trim())) {
    user.accessCode = generateEasyAccessCode(user.fullName, userList, user.id);
  }

  // Handle temporary bans first
  if (user.bannedUntil) {
    const banExp = new Date(user.bannedUntil).getTime();
    if (Number.isFinite(banExp) && banExp > nowMs) {
      user.status = 'banned';
      return user;
    } else {
      user.bannedUntil = null;
      user.banReason = '';
      if (user.status === 'banned') {
        user.status = 'active';
      }
    }
  }

  // Automatic Shift: If a Pro or time-limited feature grant has expired, automatically shift back to Personal Use Only (Free Lifetime Edition)
  if (!user.isMasterAccount) {
    const hasTimeExpired =
      Boolean(user.accessExpiresAt) &&
      user.durationUnit !== 'unlimited' &&
      Number.isFinite(new Date(user.accessExpiresAt!).getTime()) &&
      new Date(user.accessExpiresAt!).getTime() < nowMs;

    if (hasTimeExpired || user.status === 'expired') {
      const wasProOrTimed = user.profileId !== 'personal-trial' || hasTimeExpired;
      const previousProfile = user.profileId;
      const personalTpl = DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];

      user.previousProProfileId = previousProfile;
      user.proExpiredAndShiftedAt = new Date().toISOString();
      user.profileId = 'personal-trial';
      user.proUpgradeStatus = 'none';
      user.status = 'active';
      user.durationUnit = 'unlimited';
      user.durationValue = 1;
      user.accessExpiresAt = null;
      user.features = { ...personalTpl.features };
      user.limits = { ...personalTpl.limits };
      const shiftStamp = formatPktTimestampForEmail(user.proExpiredAndShiftedAt);
      const shiftTag = `[Auto-Shifted from ${previousProfile} to Personal Use Only on ${shiftStamp}]`;
      if (!String(user.adminNotes || '').includes('Auto-Shifted from')) {
        user.adminNotes = `${user.adminNotes ? `${user.adminNotes} | ` : ''}${shiftTag}`.slice(0, 400);
      }

      if (wasProOrTimed) {
        appendAdminAudit(
          'system',
          'Timed Feature / Pro Duration Expired — Reverted to Personal Use Only',
          `User ${user.fullName} (${user.email}, code ${user.accessCode}) selected feature/Pro duration expired and automatically reverted to Personal Use Only (Free Lifetime Edition).`,
          'warning'
        );
        persistUsersStore();
        void dispatchLicenseLifecycleEmailToUserAndAdmin(user, 'pro-expired-shifted-personal');
      }
    }
  }

  // Ensure Personal Use Only ('personal-trial') accounts have updated default personal facilities (when no active timed grant is running)
  if (user.profileId === 'personal-trial' && !user.isMasterAccount) {
    const personalTpl = DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];
    const hasActiveTimedFeatureGrant =
      Boolean(user.accessExpiresAt) &&
      user.durationUnit !== 'unlimited' &&
      new Date(user.accessExpiresAt!).getTime() >= nowMs;

    if (!hasActiveTimedFeatureGrant) {
      user.durationUnit = 'unlimited';
      user.accessExpiresAt = null;
    }
    if (user.status === 'expired') {
      user.status = 'active';
    }
    if (!hasActiveTimedFeatureGrant) {
      user.features.allowEmbossingDisplayMode = true;
      user.features.allowHardwareEmbossing = true;
      user.limits.maxExportsPerDay = 999999;
      user.limits.maxEmbossPagesPerDay = 999999;
      user.limits.enforcePersonalWatermark = false;
    }
    if (typeof user.limits.maxBrailleDisplayCells !== 'number') {
      user.limits.maxBrailleDisplayCells = personalTpl.limits.maxBrailleDisplayCells || 32;
    }
    if (typeof user.limits.maxExportLinesPerPage !== 'number') {
      user.limits.maxExportLinesPerPage = personalTpl.limits.maxExportLinesPerPage || 28;
      user.limits.maxExportCharsPerLine = personalTpl.limits.maxExportCharsPerLine || 40;
      user.limits.maxPagesPerDocument = 1;
    }
  } else {
    if (typeof user.features.allowEmbossingDisplayMode !== 'boolean') {
      user.features.allowEmbossingDisplayMode = true;
    }
    if (typeof user.limits.maxBrailleDisplayCells !== 'number') {
      user.limits.maxBrailleDisplayCells = user.profileId === 'full-access' ? 160 : 80;
    }
    if (typeof user.limits.maxExportLinesPerPage !== 'number') {
      user.limits.maxExportLinesPerPage = user.profileId === 'full-access' ? 1000 : 40;
      user.limits.maxExportCharsPerLine = user.profileId === 'full-access' ? 1000 : 50;
    }
    user.limits.maxExportsPerDay = Math.max(999999, user.limits.maxExportsPerDay || 999999);
    user.limits.maxEmbossPagesPerDay = Math.max(999999, user.limits.maxEmbossPagesPerDay || 999999);
    user.limits.enforcePersonalWatermark = false;
  }

  return user;
}

function normalizeUsername(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);
}

function isUsernameTaken(
  candidateUsername: string,
  excludeUserId?: string,
  userList: RegisteredSBrailleUser[] = registeredUsers
): boolean {
  const norm = normalizeUsername(candidateUsername);
  if (!norm || norm.length < 3) return true;
  if (norm === OWNER_DEFAULT_USERNAME && excludeUserId !== MASTER_USER_ID) {
    return true;
  }
  return userList.some(
    (u) =>
      u.id !== excludeUserId &&
      typeof u.username === 'string' &&
      normalizeUsername(u.username) === norm
  );
}

function suggestAvailableUsernames(
  baseInput: string,
  excludeUserId?: string,
  userList: RegisteredSBrailleUser[] = registeredUsers
): string[] {
  let root = normalizeUsername(baseInput).replace(/[._-]+$/g, '');
  if (root.length < 3) root = 'sbraille_user';
  const candidates = [
    `${root}_pk`,
    `${root}2026`,
    `${root}_sbr`,
    `${root}_${Math.floor(100 + Math.random() * 899)}`,
    `${root}_braille`,
  ];
  const results: string[] = [];
  for (const c of candidates) {
    const norm = normalizeUsername(c);
    if (norm.length >= 3 && !isUsernameTaken(norm, excludeUserId, userList) && !results.includes(norm)) {
      results.push(norm);
    }
    if (results.length >= 3) break;
  }
  return results;
}

function sanitizeUserForClient(user: RegisteredSBrailleUser): RegisteredSBrailleUser {
  const copy = { ...user };
  delete copy.passwordHash;
  delete copy.passwordSalt;
  delete copy.emailVerificationCode;
  delete copy.passwordResetCodeHash;
  delete copy.passwordResetCodeSalt;
  delete copy.passwordResetExpiresAt;
  delete copy.passwordResetAttempts;
  return copy;
}

function createMathChallenge(): {
  challengeToken: string;
  questionText: string;
  question: string;
  expiresAt: number;
} {
  const ops = ['+', '-', '×'] as const;
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a = 0;
  let b = 0;
  let answer = 0;
  if (op === '+') {
    a = Math.floor(4 + Math.random() * 14);
    b = Math.floor(2 + Math.random() * 10);
    answer = a + b;
  } else if (op === '-') {
    a = Math.floor(12 + Math.random() * 14);
    b = Math.floor(2 + Math.random() * 9);
    answer = a - b;
  } else {
    a = Math.floor(2 + Math.random() * 8);
    b = Math.floor(2 + Math.random() * 6);
    answer = a * b;
  }
  // Generous 60-minute window so screen-reader and low-vision users never lose their form progress
  const expMs = Date.now() + 60 * 60 * 1000;
  const payload = JSON.stringify({ ans: String(answer), exp: expMs, nonce: crypto.randomBytes(6).toString('hex') });
  const payloadB64 = Buffer.from(payload, 'utf8').toString('base64url');
  const sigB64 = crypto.createHmac('sha256', ADMIN_SESSION_SECRET).update(payloadB64).digest('base64url');
  const spokenOp = op === '+' ? 'plus' : op === '-' ? 'minus' : 'times';
  const questionText = `What is ${a} ${spokenOp} ${b}?`;
  return {
    challengeToken: `${payloadB64}.${sigB64}`,
    questionText,
    question: questionText,
    expiresAt: expMs,
  };
}

function verifyMathChallenge(challengeToken: string, userAnswerRaw: string): { valid: boolean; error?: string } {
  if (!challengeToken || !challengeToken.includes('.')) {
    return { valid: false, error: 'Security check expired or missing. A fresh math question has been loaded — please solve it and try again.' };
  }
  const cleanAns = String(userAnswerRaw || '').trim();
  if (!cleanAns) {
    return { valid: false, error: 'Please enter the answer to the mathematical security challenge.' };
  }
  const parts = challengeToken.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, error: 'Security check could not be verified. A new math question has been loaded.' };
  }
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto.createHmac('sha256', ADMIN_SESSION_SECRET).update(payloadB64).digest('base64url');
  if (!timingSafeStringMatch(sigB64, expectedSig)) {
    return { valid: false, error: 'Security check expired because the server restarted. Please solve the fresh math question below.' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return { valid: false, error: 'Mathematical challenge expired. Please solve the fresh math question below.' };
    }
    if (!timingSafeStringMatch(String(parsed.ans).trim(), cleanAns)) {
      return { valid: false, error: 'Incorrect mathematical challenge answer. Please solve the new math question below.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'Could not verify mathematical challenge. Please solve the new question below.' };
  }
}

function coerceAndHydrateUserRecord(
  raw: Partial<RegisteredSBrailleUser>,
  existing?: RegisteredSBrailleUser,
  currentList: RegisteredSBrailleUser[] = registeredUsers
): RegisteredSBrailleUser | null {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.id === MASTER_USER_ID || raw.isMasterAccount === true) {
    return buildMasterUserRecord({ ...existing, ...raw });
  }
  const email = typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : existing?.email || '';
  const usernameRaw = typeof raw.username === 'string' ? normalizeUsername(raw.username) : existing?.username || '';
  const fullName = typeof raw.fullName === 'string' && raw.fullName.trim() ? raw.fullName.trim() : existing?.fullName || '';
  if (!email && !usernameRaw && !fullName) return null;

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : existing?.id || `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  if (deletedUserIds.has(id)) return null;

  const nowIso = new Date().toISOString();
  const profileId: UserProfilePresetId =
    raw.profileId === 'full-access' || raw.profileId === 'personal-free' || raw.profileId === 'custom' || raw.profileId === 'personal-trial'
      ? raw.profileId
      : existing?.profileId || 'personal-trial';
  const tpl = DEFAULT_USER_PROFILE_TEMPLATES[profileId] || DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];

  const merged: RegisteredSBrailleUser = {
    id,
    userToken:
      (typeof raw.userToken === 'string' && raw.userToken.trim()) ||
      existing?.userToken ||
      `utok_${crypto.randomBytes(24).toString('hex')}`,
    username: usernameRaw || normalizeUsername(email.split('@')[0] || fullName || 'user'),
    passwordSalt:
      (typeof raw.passwordSalt === 'string' && raw.passwordSalt.trim()) ||
      existing?.passwordSalt ||
      undefined,
    passwordHash:
      (typeof raw.passwordHash === 'string' && raw.passwordHash.trim()) ||
      existing?.passwordHash ||
      undefined,
    emailVerified:
      typeof raw.emailVerified === 'boolean'
        ? raw.emailVerified
        : typeof existing?.emailVerified === 'boolean'
        ? existing.emailVerified
        : true,
    emailVerificationCode: raw.emailVerificationCode ?? existing?.emailVerificationCode,
    fullName: fullName || usernameRaw || email,
    countryCode: raw.countryCode || existing?.countryCode || '+92',
    whatsappNumber: raw.whatsappNumber || existing?.whatsappNumber || '',
    fullWhatsapp: raw.fullWhatsapp || existing?.fullWhatsapp || '+92',
    email: email || `${usernameRaw}@sbraille.local`,
    accountType: raw.accountType || existing?.accountType || 'Individual / Personal',
    organizationName: raw.organizationName ?? existing?.organizationName ?? '',
    gender: raw.gender ?? existing?.gender ?? '',
    dateOfBirth: raw.dateOfBirth ?? existing?.dateOfBirth ?? '',
    city: raw.city ?? existing?.city ?? '',
    country: raw.country ?? existing?.country ?? '',
    cityCountry: raw.cityCountry ?? existing?.cityCountry ?? '',
    messageForShahid: raw.messageForShahid ?? existing?.messageForShahid ?? '',
    requestType: raw.requestType || existing?.requestType || 'try-before-buy',
    status: raw.status || existing?.status || 'active',
    profileId,
    proUpgradeStatus: raw.proUpgradeStatus || existing?.proUpgradeStatus || (profileId === 'full-access' ? 'approved' : 'none'),
    proUpgradeRequestedAt: raw.proUpgradeRequestedAt ?? existing?.proUpgradeRequestedAt ?? null,
    proUpgradeMessage: raw.proUpgradeMessage ?? existing?.proUpgradeMessage ?? '',
    durationValue: typeof raw.durationValue === 'number' ? raw.durationValue : existing?.durationValue ?? tpl.defaultDurationValue,
    durationUnit: raw.durationUnit || existing?.durationUnit || tpl.defaultDurationUnit,
    accessGrantedAt: raw.accessGrantedAt || existing?.accessGrantedAt || nowIso,
    accessExpiresAt: raw.accessExpiresAt !== undefined ? raw.accessExpiresAt : existing?.accessExpiresAt ?? null,
    bannedUntil: raw.bannedUntil !== undefined ? raw.bannedUntil : existing?.bannedUntil ?? null,
    banReason: raw.banReason ?? existing?.banReason ?? '',
    features: {
      ...tpl.features,
      ...(existing?.features || {}),
      ...(raw.features || {}),
    },
    limits: {
      ...tpl.limits,
      ...(existing?.limits || {}),
      ...(raw.limits || {}),
    },
    createdAt: raw.createdAt || existing?.createdAt || nowIso,
    lastActiveAt: raw.lastActiveAt || existing?.lastActiveAt || nowIso,
    totalActiveSeconds: Math.max(raw.totalActiveSeconds || 0, existing?.totalActiveSeconds || 0),
    sessionCount: Math.max(raw.sessionCount || 1, existing?.sessionCount || 1),
    exportsTodayCount: raw.exportsTodayCount ?? existing?.exportsTodayCount ?? 0,
    embossPagesTodayCount: raw.embossPagesTodayCount ?? existing?.embossPagesTodayCount ?? 0,
    lastQuotaDate: raw.lastQuotaDate || existing?.lastQuotaDate || getCurrentPktDateString(),
    deviceInfo: raw.deviceInfo || existing?.deviceInfo || {
      ipAddress: 'Restored Session',
      userAgent: 'SBraille Client',
      platformOs: 'Desktop',
      browserName: 'Browser',
      screenResolution: 'Standard',
      language: 'en',
      timezone: 'Asia/Karachi',
    },
    adminNotes: raw.adminNotes ?? existing?.adminNotes ?? '',
    isMasterAccount: Boolean(raw.isMasterAccount || existing?.isMasterAccount),
    accessCode: raw.accessCode || existing?.accessCode || generateEasyAccessCode(usernameRaw || fullName, currentList, id),
    organizationLicenseId: raw.organizationLicenseId ?? existing?.organizationLicenseId,
    organizationPlan: raw.organizationPlan ?? existing?.organizationPlan,
    organizationMaxSeats: raw.organizationMaxSeats ?? existing?.organizationMaxSeats,
    oneDayTrialClaimed:
      existing?.oneDayTrialClaimed === true ||
      raw.oneDayTrialClaimed === true ||
      claimedTrialRegistry.userIds.has(id) ||
      (email ? claimedTrialRegistry.emails.has(email) : false) ||
      (normalizePhoneDigits(raw.fullWhatsapp || existing?.fullWhatsapp || '').length >= 8
        ? claimedTrialRegistry.whatsappNumbers.has(normalizePhoneDigits(raw.fullWhatsapp || existing?.fullWhatsapp || ''))
        : false),
    oneDayTrialClaimedAt: existing?.oneDayTrialClaimedAt ?? raw.oneDayTrialClaimedAt ?? null,
    oneDayTrialExpiresAt: existing?.oneDayTrialExpiresAt ?? raw.oneDayTrialExpiresAt ?? null,
    oneDayTrialSource: existing?.oneDayTrialSource ?? raw.oneDayTrialSource ?? null,
  };
  return refreshUserComputedStatus(merged, currentList);
}

function loadUsersStore(): RegisteredSBrailleUser[] {
  const byKey = new Map<string, RegisteredSBrailleUser>();

  for (const filePath of [USERS_STORE_PERSISTENT_FILE, USERS_STORE_TMP_FILE]) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (!item || typeof item !== 'object') continue;
            const itemId = typeof item.id === 'string' ? item.id.trim() : '';
            if (itemId && deletedUserIds.has(itemId) && itemId !== MASTER_USER_ID) continue;
            const key =
              itemId === MASTER_USER_ID || item.isMasterAccount
                ? MASTER_USER_ID
                : itemId || (typeof item.email === 'string' ? item.email.toLowerCase() : '');
            if (!key) continue;
            const prev = byKey.get(key);
            const hydrated = coerceAndHydrateUserRecord(item, prev, Array.from(byKey.values()));
            if (hydrated) {
              byKey.set(key, hydrated);
            }
          }
        }
      }
    } catch {
      // Ignore read errors
    }
  }

  const list = Array.from(byKey.values());
  const existingMasterIdx = list.findIndex(
    (u) => u.id === MASTER_USER_ID || u.isMasterAccount === true
  );
  if (existingMasterIdx >= 0) {
    list[existingMasterIdx] = buildMasterUserRecord(list[existingMasterIdx]);
  } else {
    list.unshift(buildMasterUserRecord());
  }

  list.forEach((u) => {
    if (!u.username || !u.username.trim()) {
      if (u.isMasterAccount) {
        u.username = OWNER_DEFAULT_USERNAME;
      } else {
        const base = normalizeUsername(u.email?.split('@')[0] || u.fullName || 'user');
        u.username = isUsernameTaken(base, u.id, list)
          ? suggestAvailableUsernames(base, u.id, list)[0] || `user_${Date.now().toString().slice(-4)}`
          : base;
      }
    }
    if (typeof u.emailVerified !== 'boolean') {
      u.emailVerified = true;
    }
    refreshUserComputedStatus(u, list);
  });
  return list;
}

function mergeUsersFromClientVault(
  vaultUsers: unknown,
  isAdminAuthorized = false
): number {
  // Security: Never accept unauthenticated account-vault merges from client requests.
  if (!isAdminAuthorized || !Array.isArray(vaultUsers) || vaultUsers.length === 0) return 0;
  let restoredCount = 0;

  for (const raw of vaultUsers) {
    if (!raw || typeof raw !== 'object') continue;
    const candidate = raw as Partial<RegisteredSBrailleUser>;
    const candidateId = typeof candidate.id === 'string' ? candidate.id.trim() : '';
    if (candidateId && deletedUserIds.has(candidateId)) continue;
    if (candidate.isMasterAccount || candidateId === MASTER_USER_ID) continue;

    const normUser = typeof candidate.username === 'string' ? normalizeUsername(candidate.username) : '';
    const normEmail = typeof candidate.email === 'string' ? candidate.email.trim().toLowerCase() : '';
    if (!normUser && !normEmail) continue;

    const existing = registeredUsers.find(
      (u) =>
        (candidateId && u.id === candidateId) ||
        (normUser && typeof u.username === 'string' && normalizeUsername(u.username) === normUser) ||
        (normEmail && u.email.toLowerCase() === normEmail)
    );

    if (!existing) {
      const hydrated = coerceAndHydrateUserRecord(candidate, undefined, registeredUsers);
      if (hydrated) {
        registeredUsers.push(hydrated);
        restoredCount++;
      }
    } else if (candidate.profileId && existing.profileId === 'personal-trial' && candidate.profileId !== 'personal-trial') {
      const merged = coerceAndHydrateUserRecord(candidate, existing, registeredUsers);
      if (merged) {
        Object.assign(existing, merged);
        restoredCount++;
      }
    }
  }

  if (restoredCount > 0) {
    persistUsersStore();
  }
  return restoredCount;
}

function findOrRestoreUserFromRequest(
  userToken: string,
  _cachedUserRaw?: unknown
): RegisteredSBrailleUser | undefined {
  // Security: Only authenticate via exact match against server-stored cryptographically random session tokens.
  // Never trust client-supplied cachedUser objects, token prefixes, or static/offline tokens.
  if (!userToken || typeof userToken !== 'string') return undefined;
  const trimmed = userToken.trim();
  if (
    trimmed.length < 20 ||
    trimmed.startsWith('utok_offline_') ||
    trimmed === LEGACY_STATIC_MASTER_TOKEN
  ) {
    return undefined;
  }
  return registeredUsers.find(
    (u) => typeof u.userToken === 'string' && u.userToken.length > 0 && timingSafeStringMatch(u.userToken, trimmed)
  );
}

registeredUsers = loadUsersStore();
persistUsersStore();
persistAdminConfigToTmp();
persistClaimedAdminCredential(claimedAdminCredential);

async function dispatchEmailAlertToAdmin(user: RegisteredSBrailleUser): Promise<AdminEmailAlertRecord> {
  const toEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
  const userEmail = user.email;
  const signCode = user.accessCode || generateEasyAccessCode(user.fullName);
  user.accessCode = signCode;
  const planName = getProfilePlanDisplayName(user.profileId);

  const actionLabel =
    user.requestType === 'ask-to-join'
      ? 'Requested Full SBraille Pro License'
      : 'Activated Free Forever Personal Edition';
  const subject = `Welcome to SBraille — Your account is ready`;
  const deviceSummary = `${user.deviceInfo.platformOs} • ${user.deviceInfo.browserName} • Screen ${user.deviceInfo.screenResolution} • Lang ${user.deviceInfo.language}`;

  const bodyText = [
    `Hello ${user.fullName},`,
    ``,
    `Welcome to SBraille! Thank you for verifying your email address — your free Personal Edition account is now active and ready to use on your phone, computer, or Braille display.`,
    ``,
    `Your account summary:`,
    ``,
    `• Username: ${user.username || user.email}`,
    `• Reference code: ${signCode}`,
    user.fullWhatsapp ? `• WhatsApp: ${user.fullWhatsapp}` : null,
    user.cityCountry ? `• Location: ${user.cityCountry}` : null,
    `• Current plan: ${planName}`,
    `• Activated: ${formatPktTimestampForEmail(user.createdAt)}`,
    ``,
    `Whenever you are ready to explore, here is what is included right away:`,
    ``,
    `• Access to 331 languages and 372 Braille tables, including Urdu Grade 1 and 2, English UEB, Arabic, and Nemeth Math.`,
    `• Unlimited pages using direct 6-key Perkins entry.`,
    `• Clean single-page exports whenever you need them, with support for 260 embossers and 73 refreshable Braille displays.`,
    ``,
    `If you ever need help setting up your Braille display or choosing a Pro plan, simply reply to this email or reach us on WhatsApp at +92 300 5155202. We are always happy to help.`,
    ``,
    `Warm regards,\nThe SBraille Team`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const bodyHtml = buildExecutiveHtmlEmail(subject, bodyText, signCode, planName, 'Your Account Reference Code');
  const recipients = Array.from(new Set([toEmail, userEmail].filter(Boolean)));

  const deliveryResult = await deliverEmailThroughConfiguredProviders({
    recipients,
    adminEmail: toEmail,
    userEmail,
    userFullName: user.fullName,
    userWhatsapp: user.fullWhatsapp,
    signCode,
    planName,
    expiresPkt: 'Unlimited Lifetime Personal Edition',
    subject,
    bodyText,
    bodyHtml,
    eventType: 'registration',
  });

  const record: AdminEmailAlertRecord = {
    id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    toEmail,
    ccEmail: userEmail,
    recipientList: recipients,
    eventType: 'registration',
    subject,
    bodyText,
    bodyHtml,
    providerUsed: deliveryResult.providerUsed,
    userId: user.id,
    userFullName: user.fullName,
    userEmail: user.email,
    userWhatsapp: user.fullWhatsapp,
    requestType: user.requestType,
    ipAddress: user.deviceInfo.ipAddress,
    deviceSummary,
    createdAt: new Date().toISOString(),
    deliveryStatus: deliveryResult.deliveryStatus,
    deliveryDetail: deliveryResult.deliveryDetail,
  };

  emailAlertOutbox.unshift(record);
  if (emailAlertOutbox.length > 200) {
    emailAlertOutbox.length = 200;
  }
  persistEmailAlertsOutbox();
  return record;
}

function getEnvAdminCredentials(): { configured: boolean; username: string; password: string } {
  const rawPass = typeof process.env.ADMIN_PASSWORD === 'string' ? process.env.ADMIN_PASSWORD.trim() : '';
  const rawUser = typeof process.env.ADMIN_USERNAME === 'string' ? process.env.ADMIN_USERNAME.trim() : '';
  const configured =
    rawPass.length > 0 &&
    rawPass !== 'YOUR_ADMIN_PASSWORD' &&
    rawPass !== 'CHANGE_ME';
  return {
    configured,
    username: rawUser.length > 0 ? rawUser : OWNER_DEFAULT_USERNAME,
    password: configured ? rawPass : '',
  };
}

function scryptHashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeStringMatch(input: string, expected: string): boolean {
  const salt = 'sbraille-admin-compare';
  const h1 = crypto.scryptSync(input, salt, 32);
  const h2 = crypto.scryptSync(expected, salt, 32);
  return crypto.timingSafeEqual(h1, h2);
}

function verifyScryptPassword(password: string, salt: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function createAdminSessionToken(username: string): { token: string; expiresAt: string } {
  const timeoutMins = Math.max(15, Math.min(1440, adminSystemConfig.securityPolicy.sessionTimeoutMinutes || 240));
  const expMs = Date.now() + timeoutMins * 60 * 1000;
  const payloadObj = {
    sub: username,
    exp: expMs,
    epoch: adminSessionEpoch,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sigB64 = crypto.createHmac('sha256', ADMIN_SESSION_SECRET).update(payloadB64).digest('base64url');
  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt: new Date(expMs).toISOString(),
  };
}

function verifyAdminSessionToken(authHeader: string | undefined): { valid: boolean; username?: string } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false };
  }
  const rawToken = authHeader.slice('Bearer '.length).trim();
  const dotIdx = rawToken.indexOf('.');
  if (dotIdx <= 0) return { valid: false };
  const payloadB64 = rawToken.slice(0, dotIdx);
  const sigB64 = rawToken.slice(dotIdx + 1);

  const expectedSigB64 = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSigB64, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false };
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return { valid: false };
    }
    if (decoded.epoch !== adminSessionEpoch) {
      return { valid: false };
    }
    return { valid: true, username: String(decoded.sub || 'admin') };
  } catch {
    return { valid: false };
  }
}

function requireAdminAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const verified = verifyAdminSessionToken(req.headers.authorization);
  if (!verified.valid) {
    res.status(401).json({
      error: 'Admin session expired or unauthorized. Please sign in to the SBraille Admin Panel.',
    });
    return;
  }
  (req as express.Request & { adminUsername?: string }).adminUsername = verified.username;
  next();
}

function computeTelemetrySummary(): AdminTelemetrySummary {
  let welcomeCachedCount = 0;
  let farewellCachedCount = 0;
  for (const v of NATURAL_VOICES) {
    if (voiceCache.has(v.id) || readDiskCachedVoice(v.id, v.label)) welcomeCachedCount++;
  }
  for (const v of FAREWELL_VARIATIONS) {
    if (farewellVoiceCache.has(v.id) || readDiskCachedFarewellVoice(v.id, v.label)) farewellCachedCount++;
  }
  let urSlides = 0;
  let enSlides = 0;
  for (const slide of SBRAILLE_TOUR_SLIDES) {
    if (findExistingTourAudio('ur', slide.id)) urSlides++;
    if (findExistingTourAudio('en', slide.id)) enSlides++;
  }

  const urShowcaseCandidates = [
    path.join(BUSINESS_SHOWCASE_DIR, 'SBraille_v1_Urdu_Business_Showcase_5Min.mp4'),
    path.join(DIST_BUSINESS_SHOWCASE_DIR, 'SBraille_v1_Urdu_Business_Showcase_5Min.mp4'),
  ];
  const enShowcaseCandidates = [
    path.join(BUSINESS_SHOWCASE_DIR, 'SBraille_v1_English_Business_Showcase_5Min.mp4'),
    path.join(DIST_BUSINESS_SHOWCASE_DIR, 'SBraille_v1_English_Business_Showcase_5Min.mp4'),
  ];

  const apiKey = process.env.GEMINI_API_KEY;
  return {
    serverTimeIso: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    nodeVersion: process.version,
    geminiTtsConfigured: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
    ffmpegAvailable: Boolean(FFMPEG_BIN),
    welcomeVoicesCached: welcomeCachedCount,
    farewellVoicesCached: farewellCachedCount,
    tourUrduSlidesCached: urSlides,
    tourEnglishSlidesCached: enSlides,
    totalTourSlides: SBRAILLE_TOUR_SLIDES.length,
    businessUrduVideoReady: urShowcaseCandidates.some((p) => fs.existsSync(p)),
    businessEnglishVideoReady: enShowcaseCandidates.some((p) => fs.existsSync(p)),
    emailProviderStatus: getEmailProviderConfigStatus(),
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '25mb' }));

  const ALLOWED_USER_CORS_ORIGINS = new Set([
    'https://sbraille.ai.studio',
    'https://sbraille-1.ai.studio',
    'https://sbraille.github.io',
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  app.use('/api', (req, res, next) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    if (origin && ALLOWED_USER_CORS_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'SBraille', version: '1.0' });
  });

  /**
   * Generates or returns cached natural human voiceover audio for the launch welcome announcement
   * using Gemini TTS, rotating prebuilt voices per index and persisting WAV clips on disk
   * so previously generated studio voices remain available offline.
   */
  app.get('/api/welcome-voice', async (req, res) => {
    const rawIdx = typeof req.query.voiceIdx === 'string' ? parseInt(req.query.voiceIdx, 10) : 0;
    const safeIdx = Number.isFinite(rawIdx) && rawIdx >= 0 ? rawIdx : 0;
    const selected = NATURAL_VOICES[safeIdx % NATURAL_VOICES.length];
    const forceRefresh = req.query.refresh === '1';

    if (!forceRefresh) {
      // 1. Check fast in-memory cache
      const memCached = voiceCache.get(selected.id);
      if (memCached) {
        res.json({
          ...memCached,
          cached: true,
          script: WELCOME_SPOKEN_SCRIPT,
        });
        return;
      }

      // 2. Check persistent disk cache
      const diskCached = readDiskCachedVoice(selected.id, selected.label);
      if (diskCached) {
        voiceCache.set(selected.id, diskCached);
        res.json({
          ...diskCached,
          cached: true,
          script: WELCOME_SPOKEN_SCRIPT,
        });
        return;
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        voiceId: selected.id,
        voiceLabel: selected.label,
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        apiVersion: 'v1beta',
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let lastStatus = 500;
    let lastError = 'TTS generation failed';
    const modelErrors: string[] = [];

    for (const modelName of TTS_MODELS) {
      try {
        const isGemini38 = modelName.startsWith('gemini-3.8-');
        const response = await ai.models.generateContent({
          model: modelName,
          contents: isGemini38
            ? [
                {
                  role: 'user',
                  parts: [
                    {
                      text: WELCOME_SPOKEN_SCRIPT,
                      speechMetadata: {
                        style: selected.style,
                      },
                    },
                  ],
                },
              ]
            : WELCOME_SPOKEN_SCRIPT,
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: selected.id,
                },
              },
            },
          },
        });

        const parts = response.candidates?.[0]?.content?.parts || [];
        let audioBase64 = '';
        let rawMimeType = 'audio/wav';

        for (const part of parts) {
          if (part.inlineData?.data) {
            audioBase64 = part.inlineData.data;
            if (part.inlineData.mimeType) {
              rawMimeType = part.inlineData.mimeType;
            }
            break;
          }
        }

        if (!audioBase64) {
          lastStatus = 502;
          lastError = `No audio data returned by ${modelName}.`;
          modelErrors.push(`${modelName}: ${lastError}`);
          continue;
        }

        const rawBuf = Buffer.from(audioBase64, 'base64');
        const { wavBuf, mimeType } = wrapPcmAsWavIfNeeded(rawBuf, rawMimeType);
        const wavBase64 = wavBuf.toString('base64');

        writeDiskCachedVoice(selected.id, wavBuf);

        const payload: CachedVoiceAudio = {
          audioBase64: wavBase64,
          mimeType,
          voiceId: selected.id,
          voiceLabel: selected.label,
          modelUsed: modelName,
        };
        voiceCache.set(selected.id, payload);

        res.json({
          ...payload,
          cached: false,
          script: WELCOME_SPOKEN_SCRIPT,
        });
        return;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'TTS generation failed';
        lastError = msg;
        modelErrors.push(`${modelName}: ${msg}`);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
          lastStatus = 429;
        } else if (msg.includes('403') || msg.includes('400')) {
          lastStatus = 403;
        } else {
          lastStatus = 500;
        }
        console.error(`Gemini TTS (${modelName}) /api/welcome-voice error:`, msg);
      }
    }

    res.status(lastStatus).json({
      error: lastError,
      modelErrors,
      quotaExceeded: modelErrors.some((e) => e.includes('429') || e.includes('RESOURCE_EXHAUSTED')),
      voiceId: selected.id,
      voiceLabel: selected.label,
    });
  });

  /**
   * Generates or returns cached natural human voiceover audio for the SBraille exit ("Allah Hafiz")
   * announcement using Gemini TTS, rotating voices & unique scripts each time and persisting WAV clips
   * on disk so natural studio farewell voices remain available offline.
   */
  app.get('/api/farewell-voice', async (req, res) => {
    const rawIdx = typeof req.query.voiceIdx === 'string' ? parseInt(req.query.voiceIdx, 10) : 0;
    const safeIdx = Number.isFinite(rawIdx) && rawIdx >= 0 ? rawIdx : 0;
    const slot = safeIdx % FAREWELL_VARIATIONS.length;
    const selected = FAREWELL_VARIATIONS[slot];
    const forceRefresh = req.query.refresh === '1';

    if (!forceRefresh) {
      // 1. Check fast in-memory cache
      const memCached = farewellVoiceCache.get(selected.id);
      if (memCached) {
        res.json({
          ...memCached,
          cached: true,
          variationIdx: slot,
          musicTitle: selected.musicTitle,
          script: selected.script,
        });
        return;
      }

      // 2. Check persistent disk cache
      const diskCached = readDiskCachedFarewellVoice(selected.id, selected.label);
      if (diskCached) {
        farewellVoiceCache.set(selected.id, diskCached);
        res.json({
          ...diskCached,
          cached: true,
          variationIdx: slot,
          musicTitle: selected.musicTitle,
          script: selected.script,
        });
        return;
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        voiceId: selected.id,
        voiceLabel: selected.label,
        variationIdx: slot,
        musicTitle: selected.musicTitle,
        script: selected.script,
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        apiVersion: 'v1beta',
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let lastStatus = 500;
    let lastError = 'Farewell TTS generation failed';
    const modelErrors: string[] = [];

    for (const modelName of TTS_MODELS) {
      try {
        const isGemini38 = modelName.startsWith('gemini-3.8-');
        const response = await ai.models.generateContent({
          model: modelName,
          contents: isGemini38
            ? [
                {
                  role: 'user',
                  parts: [
                    {
                      text: selected.script,
                      speechMetadata: {
                        style: selected.style,
                      },
                    },
                  ],
                },
              ]
            : selected.script,
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: selected.id,
                },
              },
            },
          },
        });

        const parts = response.candidates?.[0]?.content?.parts || [];
        let audioBase64 = '';
        let rawMimeType = 'audio/wav';

        for (const part of parts) {
          if (part.inlineData?.data) {
            audioBase64 = part.inlineData.data;
            if (part.inlineData.mimeType) {
              rawMimeType = part.inlineData.mimeType;
            }
            break;
          }
        }

        if (!audioBase64) {
          lastStatus = 502;
          lastError = `No audio data returned by ${modelName}.`;
          modelErrors.push(`${modelName}: ${lastError}`);
          continue;
        }

        const rawBuf = Buffer.from(audioBase64, 'base64');
        const { wavBuf, mimeType } = wrapPcmAsWavIfNeeded(rawBuf, rawMimeType);
        const wavBase64 = wavBuf.toString('base64');

        writeDiskCachedFarewellVoice(selected.id, wavBuf);

        const payload: CachedVoiceAudio = {
          audioBase64: wavBase64,
          mimeType,
          voiceId: selected.id,
          voiceLabel: selected.label,
          modelUsed: modelName,
        };
        farewellVoiceCache.set(selected.id, payload);

        res.json({
          ...payload,
          cached: false,
          variationIdx: slot,
          musicTitle: selected.musicTitle,
          script: selected.script,
        });
        return;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Farewell TTS generation failed';
        lastError = msg;
        modelErrors.push(`${modelName}: ${msg}`);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
          lastStatus = 429;
        } else if (msg.includes('403') || msg.includes('400')) {
          lastStatus = 403;
        } else {
          lastStatus = 500;
        }
        console.error(`Gemini TTS (${modelName}) /api/farewell-voice error:`, msg);
      }
    }

    res.status(lastStatus).json({
      error: lastError,
      modelErrors,
      quotaExceeded: modelErrors.some((e) => e.includes('429') || e.includes('RESOURCE_EXHAUSTED')),
      voiceId: selected.id,
      voiceLabel: selected.label,
      variationIdx: slot,
      musicTitle: selected.musicTitle,
      script: selected.script,
    });
  });

  /**
   * Returns which tour slides already have recorded studio audio files (MP3 or WAV) on disk.
   */
  app.get('/api/tour-status', (req, res) => {
    const lang: TourLanguage = req.query.lang === 'en' ? 'en' : 'ur';
    const recordedSlides: Record<string, { recorded: boolean; url: string }> = {};
    let recordedCount = 0;

    for (const slide of SBRAILLE_TOUR_SLIDES) {
      const found = findExistingTourAudio(lang, slide.id);
      const exists = Boolean(found);
      if (exists) recordedCount++;
      recordedSlides[slide.id] = {
        recorded: exists,
        url: found ? found.staticUrl : `/tour-audio/${lang}/${slide.id}.mp3`,
      };
    }

    res.json({
      lang,
      totalSlides: SBRAILLE_TOUR_SLIDES.length,
      recordedCount,
      slides: recordedSlides,
    });
  });

  /**
   * Generates or serves permanently recorded natural multi-voice audio narration for each SBraille Tour slide
   * in Urdu (default) or English, using distinct humanized Gemini studio voices per feature.
   */
  app.get('/api/tour-voice', async (req, res) => {
    const lang: TourLanguage = req.query.lang === 'en' ? 'en' : 'ur';
    const slideId = typeof req.query.slideId === 'string' ? req.query.slideId : 'slide-01';
    const forceRefresh = req.query.refresh === '1';

    const slide = getTourSlideById(slideId);
    if (!slide) {
      res.status(404).json({ error: `Unknown tour slide: ${slideId}` });
      return;
    }

    const cacheKey = `${lang}:${slide.id}`;
    const voiceLabel = lang === 'ur' ? slide.voiceRoleUr : slide.voiceRoleEn;
    const scriptText = lang === 'ur' ? slide.narrationUr : slide.narrationEn;
    const speechStyle = lang === 'ur' ? slide.speechStyleUr : slide.speechStyleEn;

    if (!forceRefresh) {
      const memCached = tourVoiceCache.get(cacheKey);
      if (memCached) {
        res.json({
          ...memCached,
          cached: true,
          lang,
          slideId: slide.id,
          staticUrl: memCached.staticUrl || `/tour-audio/${lang}/${slide.id}.mp3`,
        });
        return;
      }

      const diskCached = readDiskCachedTourVoice(lang, slide.id, slide.voiceName, voiceLabel);
      if (diskCached) {
        tourVoiceCache.set(cacheKey, diskCached);
        res.json({
          ...diskCached,
          cached: true,
          lang,
          slideId: slide.id,
          staticUrl: diskCached.staticUrl,
        });
        return;
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        slideId: slide.id,
        voiceId: slide.voiceName,
        voiceLabel,
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        apiVersion: 'v1beta',
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const voicesToTry = Array.from(new Set([slide.voiceName, slide.fallbackVoiceName]));
    let lastStatus = 500;
    let lastError = 'Tour voice recording failed';
    const modelErrors: string[] = [];

    for (const modelName of TTS_MODELS) {
      const isGemini38 = modelName.startsWith('gemini-3.8-');
      for (const candidateVoice of voicesToTry) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: isGemini38
              ? [
                  {
                    role: 'user',
                    parts: [
                      {
                        text: scriptText,
                        speechMetadata: {
                          style: speechStyle,
                        },
                      },
                    ],
                  },
                ]
              : `${speechStyle}\n\n${scriptText}`,
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: candidateVoice,
                  },
                },
              },
            },
          });

          const parts = response.candidates?.[0]?.content?.parts || [];
          let audioBase64 = '';
          let rawMimeType = 'audio/wav';

          for (const part of parts) {
            if (part.inlineData?.data) {
              audioBase64 = part.inlineData.data;
              if (part.inlineData.mimeType) {
                rawMimeType = part.inlineData.mimeType;
              }
              break;
            }
          }

          if (!audioBase64) {
            lastStatus = 502;
            lastError = `No audio returned by ${modelName} (${candidateVoice}).`;
            modelErrors.push(lastError);
            continue;
          }

          const rawBuf = Buffer.from(audioBase64, 'base64');
          const { wavBuf, mimeType } = wrapPcmAsWavIfNeeded(rawBuf, rawMimeType);
          const wavBase64 = wavBuf.toString('base64');

          const savedStaticUrl = writeDiskCachedTourVoice(lang, slide.id, wavBuf);

          const payload: CachedVoiceAudio & { staticUrl: string } = {
            audioBase64: wavBase64,
            mimeType,
            voiceId: candidateVoice,
            voiceLabel,
            modelUsed: modelName,
            staticUrl: savedStaticUrl,
          };
          tourVoiceCache.set(cacheKey, payload);

          res.json({
            ...payload,
            cached: false,
            lang,
            slideId: slide.id,
            staticUrl: savedStaticUrl,
          });
          return;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Tour TTS failed';
          lastError = msg;
          modelErrors.push(`${modelName}/${candidateVoice}: ${msg}`);
          if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
            lastStatus = 429;
          } else if (msg.includes('403') || msg.includes('400')) {
            lastStatus = 403;
          } else {
            lastStatus = 500;
          }
          console.error(`Gemini TTS (${modelName}/${candidateVoice}) /api/tour-voice error:`, msg);
          // If quota/auth error, stop trying other voices on the same model
          if (lastStatus === 429 || lastStatus === 403) break;
        }
      }
    }

    res.status(lastStatus).json({
      error: lastError,
      modelErrors,
      quotaExceeded: modelErrors.some((e) => e.includes('429') || e.includes('RESOURCE_EXHAUSTED')),
      slideId: slide.id,
      voiceId: slide.voiceName,
      voiceLabel,
    });
  });

  /**
   * Synthesizes natural studio Urdu or English narration for a predefined SBraille 1.0 Business Showcase scene
   * and caches the WAV file in /tmp/sbraille-showcase/audio so the 5-minute HD MP4 pipeline can assemble it.
   */
  app.get('/api/business-showcase-voice', async (req, res) => {
    const sceneId = typeof req.query.sceneId === 'string' ? req.query.sceneId : 'scene-01';
    const lang = req.query.lang === 'en' ? 'en' : 'ur';
    const forceRefresh = req.query.refresh === '1';
    const scene = getBusinessShowcaseSceneById(sceneId);
    if (!scene) {
      res.status(404).json({ error: `Unknown business showcase scene: ${sceneId}` });
      return;
    }

    const audioDir = path.join(os.tmpdir(), 'sbraille-showcase', `audio-${lang}`);
    fs.mkdirSync(audioDir, { recursive: true });
    const wavPath = path.join(audioDir, `${scene.id}.wav`);

    if (!forceRefresh && fs.existsSync(wavPath) && fs.statSync(wavPath).size > 1000) {
      const durationSec = await getAudioDurationSeconds(wavPath, 30);
      res.json({
        ok: true,
        cached: true,
        lang,
        sceneId: scene.id,
        voiceId: scene.voiceName,
        wavPath,
        durationSec,
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        apiVersion: 'v1beta',
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const scriptText = lang === 'en' ? scene.narrationEn : scene.narrationUr;
    const voiceStyle = lang === 'en' ? scene.voiceStyleEn : scene.voiceStyleUr;
    const voicesToTry = Array.from(new Set([scene.voiceName, scene.fallbackVoiceName]));
    let lastStatus = 500;
    let lastError = 'Business showcase TTS failed';
    const modelErrors: string[] = [];

    for (const modelName of TTS_MODELS) {
      const isGemini38 = modelName.startsWith('gemini-3.8-');
      for (const candidateVoice of voicesToTry) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: isGemini38
              ? [
                  {
                    role: 'user',
                    parts: [
                      {
                        text: scriptText,
                        speechMetadata: {
                          style: voiceStyle,
                        },
                      },
                    ],
                  },
                ]
              : `${voiceStyle}\n\n${scriptText}`,
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: candidateVoice,
                  },
                },
              },
            },
          });

          const parts = response.candidates?.[0]?.content?.parts || [];
          let audioBase64 = '';
          let rawMimeType = 'audio/wav';
          for (const part of parts) {
            if (part.inlineData?.data) {
              audioBase64 = part.inlineData.data;
              if (part.inlineData.mimeType) rawMimeType = part.inlineData.mimeType;
              break;
            }
          }

          if (!audioBase64) {
            lastStatus = 502;
            lastError = `No audio returned by ${modelName} (${candidateVoice}).`;
            modelErrors.push(lastError);
            continue;
          }

          const rawBuf = Buffer.from(audioBase64, 'base64');
          const { wavBuf } = wrapPcmAsWavIfNeeded(rawBuf, rawMimeType);
          fs.writeFileSync(wavPath, wavBuf);
          const durationSec = await getAudioDurationSeconds(wavPath, 30);

          res.json({
            ok: true,
            cached: false,
            lang,
            sceneId: scene.id,
            voiceId: candidateVoice,
            modelUsed: modelName,
            wavPath,
            sizeBytes: wavBuf.length,
            durationSec,
          });
          return;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Business showcase TTS failed';
          lastError = msg;
          modelErrors.push(`${modelName}/${candidateVoice}: ${msg}`);
          if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
            lastStatus = 429;
            break;
          } else if (msg.includes('403') || msg.includes('400')) {
            lastStatus = 403;
            break;
          }
        }
      }
    }

    res.status(lastStatus).json({ error: lastError, modelErrors, lang, sceneId: scene.id });
  });

  /**
   * Computes exact duration (in seconds) of a local MP3 or WAV audio file via bundled ffmpeg-static
   * (with WAV RIFF header fallback) so slide timings match every narration track with zero system ffprobe dependency.
   */
  async function getAudioDurationSeconds(filePath: string, fallbackSec: number): Promise<number> {
    try {
      // `ffmpeg -i <file>` exits non-zero (no output specified) while printing exact `Duration: HH:MM:SS.xx` to stderr
      let infoOutput = '';
      try {
        const res = await execFileAsync(FFMPEG_BIN, ['-hide_banner', '-i', filePath], {
          maxBuffer: 2 * 1024 * 1024,
        });
        infoOutput = `${res.stdout || ''}\n${res.stderr || ''}`;
      } catch (err: unknown) {
        const execErr = err as { stdout?: string; stderr?: string };
        infoOutput = `${execErr?.stdout || ''}\n${execErr?.stderr || ''}`;
      }
      const durMatch = /Duration:\s*(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/i.exec(infoOutput);
      if (durMatch) {
        const hrs = parseInt(durMatch[1], 10);
        const mins = parseInt(durMatch[2], 10);
        const secs = parseFloat(durMatch[3]);
        const total = hrs * 3600 + mins * 60 + secs;
        if (Number.isFinite(total) && total > 1 && total < 300) {
          return Number(total.toFixed(3));
        }
      }
    } catch {
      // Fall back to WAV RIFF header check below
    }

    try {
      const stat = fs.statSync(filePath);
      if (stat.size <= 44) return fallbackSec;
      const fd = fs.openSync(filePath, 'r');
      const hdr = Buffer.alloc(44);
      fs.readSync(fd, hdr, 0, 44, 0);
      fs.closeSync(fd);
      if (hdr.subarray(0, 4).toString('ascii') === 'RIFF') {
        const byteRate = hdr.readUInt32LE(28);
        if (byteRate > 0) {
          const dur = (stat.size - 44) / byteRate;
          if (Number.isFinite(dur) && dur > 1 && dur < 300) {
            return Number(dur.toFixed(3));
          }
        }
      }
    } catch {
      // Fall back to configured duration
    }
    return fallbackSec;
  }

  /**
   * Renders a universal H.264 + AAC 1280x720 HD MP4 video of the full 10-chapter SBraille Tour
   * in Urdu ('ur') or English ('en') combining client-rendered slide JPEGs, all 10 studio
   * multi-voice narrations (MP3/WAV), and a gentle copyright-free ambient harmonic music bed.
   * Saves the finished MP4 to os.tmpdir() for fast repeat downloads without bloating deployment bundles.
   */
  app.post('/api/tour-video-mp4', async (req, res) => {
    const lang: TourLanguage = req.body?.lang === 'en' ? 'en' : 'ur';
    const langLabel = lang === 'ur' ? 'Urdu' : 'English';
    const outFileName = `SBraille_v1_Tour_${langLabel}.mp4`;
    fs.mkdirSync(TOUR_VIDEO_DIR, { recursive: true });
    const cachedOutPath = path.join(TOUR_VIDEO_DIR, outFileName);
    const forceRebuild = req.body?.force === true;

    // Fast path: serve existing cached MP4 if already rendered and non-empty
    if (!forceRebuild && fs.existsSync(cachedOutPath)) {
      const stat = fs.statSync(cachedOutPath);
      if (stat.size > 50_000) {
        res.json({
          url: `/tour-video/${outFileName}`,
          filename: outFileName,
          sizeBytes: stat.size,
          cached: true,
        });
        return;
      }
    }

    const frames = Array.isArray(req.body?.frames) ? req.body.frames : [];
    const frameBySlideId = new Map<string, string>();
    for (const item of frames) {
      if (item && typeof item.slideId === 'string' && typeof item.imageBase64 === 'string') {
        frameBySlideId.set(item.slideId, item.imageBase64);
      }
    }

    if (frameBySlideId.size === 0) {
      res.status(400).json({ error: 'Slide JPEG frames are required to render the MP4 presentation.' });
      return;
    }

    let tmpDir = '';
    try {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sbraille-mp4-'));
      const videoConcatLines: string[] = [];
      const matchedAudioFiles: Array<{ slideId: string; filePath: string; ext: 'mp3' | 'wav' }> = [];
      let lastImgPath = '';
      let totalDurationSec = 0;

      for (const slide of SBRAILLE_TOUR_SLIDES) {
        const b64 = frameBySlideId.get(slide.id);
        const audioInfo = findExistingTourAudio(lang, slide.id);
        if (!b64 || !audioInfo) continue;

        const cleanB64 = b64.includes(',') ? b64.split(',')[1] : b64;
        const imgPath = path.join(tmpDir, `${slide.id}.jpg`);
        fs.writeFileSync(imgPath, Buffer.from(cleanB64, 'base64'));
        lastImgPath = imgPath;

        const durSec = await getAudioDurationSeconds(audioInfo.filePath, slide.durationSec);
        totalDurationSec += durSec;

        videoConcatLines.push(`file '${imgPath.replace(/'/g, "'\\''")}'`);
        videoConcatLines.push(`duration ${durSec}`);
        matchedAudioFiles.push({ slideId: slide.id, filePath: audioInfo.filePath, ext: audioInfo.ext });
      }

      if (!lastImgPath || matchedAudioFiles.length === 0) {
        res.status(400).json({ error: 'No matching slide frames and recorded studio voiceovers were found.' });
        return;
      }

      // If audio tracks mix MP3 and WAV formats, normalize to uniform WAV in tmpDir before concat
      const uniqueExts = new Set(matchedAudioFiles.map((a) => a.ext));
      const audioConcatLines: string[] = [];
      for (const item of matchedAudioFiles) {
        let trackPath = item.filePath;
        if (uniqueExts.size > 1) {
          const normPath = path.join(tmpDir, `${item.slideId}_norm.wav`);
          await execFileAsync(FFMPEG_BIN, [
            '-y', '-i', item.filePath, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', normPath,
          ]);
          trackPath = normPath;
        }
        audioConcatLines.push(`file '${trackPath.replace(/'/g, "'\\''")}'`);
      }

      // FFmpeg concat demuxer requires repeating the final image entry at the end
      videoConcatLines.push(`file '${lastImgPath.replace(/'/g, "'\\''")}'`);

      const videoListPath = path.join(tmpDir, 'video_slides.txt');
      const audioListPath = path.join(tmpDir, 'audio_tracks.txt');
      fs.writeFileSync(videoListPath, videoConcatLines.join('\n') + '\n', 'utf8');
      fs.writeFileSync(audioListPath, audioConcatLines.join('\n') + '\n', 'utf8');

      const tmpOutPath = path.join(tmpDir, outFileName);
      const safeDur = Math.max(5, Math.ceil(totalDurationSec + 1));

      // Gentle copyright-free studio ambient warm chord bed mixed cleanly (-24dB) under voiceover
      const ambientExpr =
        '0.018*(sin(2*PI*130.81*t)+0.8*sin(2*PI*196.00*t)+0.65*sin(2*PI*261.63*t)+0.45*sin(2*PI*329.63*t))*(0.85+0.15*sin(2*PI*0.12*t))';

      await execFileAsync(
        FFMPEG_BIN,
        [
          '-y',
          '-f', 'concat', '-safe', '0', '-i', videoListPath,
          '-f', 'concat', '-safe', '0', '-i', audioListPath,
          '-f', 'lavfi', '-t', String(safeDur), '-i', `aevalsrc=${ambientExpr}:s=24000:c=mono`,
          '-filter_complex',
          '[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=1.05[voice];[2:a]aresample=44100,aformat=channel_layouts=stereo,lowpass=f=900,volume=0.85[bed];[voice][bed]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]',
          '-map', '0:v:0',
          '-map', '[aout]',
          '-c:v', 'libx264',
          '-preset', 'veryfast',
          '-tune', 'stillimage',
          '-pix_fmt', 'yuv420p',
          '-r', '24',
          '-c:a', 'aac',
          '-b:a', '128k',
          '-movflags', '+faststart',
          '-shortest',
          tmpOutPath,
        ],
        { maxBuffer: 10 * 1024 * 1024 }
      );

      fs.copyFileSync(tmpOutPath, cachedOutPath);
      const stat = fs.statSync(cachedOutPath);

      res.json({
        url: `/tour-video/${outFileName}`,
        filename: outFileName,
        sizeBytes: stat.size,
        cached: false,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'MP4 video rendering failed';
      console.error('FFmpeg /api/tour-video-mp4 error:', msg);
      res.status(500).json({ error: `Could not render MP4 video: ${msg}` });
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {
          // Ignore temp cleanup errors
        }
      }
    }
  });

  /**
   * Converts a browser-recorded WebM stream into a universal H.264 + AAC .mp4 file
   * so live video captures always download as .mp4 across every browser.
   */
  app.post(
    '/api/convert-webm-to-mp4',
    express.raw({ type: ['video/webm', 'video/mp4', 'application/octet-stream'], limit: '120mb' }),
    async (req, res) => {
      const bodyBuf = req.body as Buffer;
      if (!Buffer.isBuffer(bodyBuf) || bodyBuf.length < 1024) {
        res.status(400).json({ error: 'Valid video payload is required for MP4 conversion.' });
        return;
      }

      let tmpDir = '';
      try {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sbraille-conv-'));
        const inPath = path.join(tmpDir, 'input.webm');
        const outPath = path.join(tmpDir, 'output.mp4');
        fs.writeFileSync(inPath, bodyBuf);

        await execFileAsync(
          FFMPEG_BIN,
          [
            '-y',
            '-i', inPath,
            '-c:v', 'libx264',
            '-preset', 'veryfast',
            '-pix_fmt', 'yuv420p',
            '-c:a', 'aac',
            '-b:a', '128k',
            '-movflags', '+faststart',
            outPath,
          ],
          { maxBuffer: 10 * 1024 * 1024 }
        );

        const mp4Buf = fs.readFileSync(outPath);
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Length', String(mp4Buf.length));
        res.send(mp4Buf);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'MP4 conversion failed';
        console.error('FFmpeg /api/convert-webm-to-mp4 error:', msg);
        res.status(500).json({ error: `Could not convert video to MP4: ${msg}` });
      } finally {
        if (tmpDir && fs.existsSync(tmpDir)) {
          try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
          } catch {
            // Ignore cleanup errors
          }
        }
      }
    }
  );

  // Serve pre-generated / disk-cached studio welcome audio, farewell audio, tour audio (MP3/WAV), and rendered MP4s directly before SPA fallback
  app.use('/welcome-audio', express.static(WELCOME_AUDIO_DIR, { maxAge: '7d' }));
  app.use('/welcome-audio', express.static(WELCOME_AUDIO_TMP_DIR, { maxAge: '7d' }));
  app.use('/farewell-audio', express.static(FAREWELL_AUDIO_DIR, { maxAge: '7d' }));
  app.use('/farewell-audio', express.static(FAREWELL_AUDIO_TMP_DIR, { maxAge: '7d' }));
  app.use('/tour-audio', express.static(TOUR_AUDIO_DIR, { maxAge: '7d' }));
  app.use('/tour-audio', express.static(TOUR_AUDIO_TMP_DIR, { maxAge: '7d' }));
  app.use('/tour-video', express.static(TOUR_VIDEO_DIR, { maxAge: '7d' }));
  app.use('/business-showcase', express.static(BUSINESS_SHOWCASE_DIR, { maxAge: '7d' }));
  app.use('/business-showcase', express.static(DIST_BUSINESS_SHOWCASE_DIR, { maxAge: '7d' }));
  app.use('/demo-audio', express.static(DEMO_AUDIO_DIR, { maxAge: '1h' }));
  app.use('/demo-audio', express.static(DIST_DEMO_AUDIO_DIR, { maxAge: '1h' }));
  app.use('/demo-video', express.static(DEMO_VIDEO_DIR, { maxAge: '1h' }));
  app.use('/demo-video', express.static(DIST_DEMO_VIDEO_DIR, { maxAge: '1h' }));

  const serveFreshDemoVideoDownload = (lang: 'ur' | 'en', res: express.Response) => {
    const fileName =
      lang === 'en'
        ? 'SBraille_v1_Complete_Studio_English_v4.mp4'
        : 'SBraille_v1_Complete_Studio_Urdu_v4.mp4';
    const candidates = [
      path.join(DEMO_VIDEO_DIR, fileName),
      path.join(DIST_DEMO_VIDEO_DIR, fileName),
    ];
    const found = candidates.find((p) => fs.existsSync(p));
    if (!found) {
      res.status(404).json({ error: 'Demonstration video not found.' });
      return;
    }
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.sendFile(found);
  };

  app.get('/api/download-demo-video', (req, res) => {
    const lang = req.query.lang === 'en' ? 'en' : 'ur';
    serveFreshDemoVideoDownload(lang, res);
  });

  app.get('/api/download-business-video', (req, res) => {
    const lang = req.query.lang === 'en' ? 'en' : 'ur';
    serveFreshDemoVideoDownload(lang, res);
  });

  app.get('/api/download-business-video-en', (_req, res) => {
    serveFreshDemoVideoDownload('en', res);
  });

  // ============================================================================
  // Same-Origin Installer Download Proxy (bypasses iframe X-Frame-Options / CORS)
  // ============================================================================

  const INSTALLER_ROUTE_SPECS = {
    android: {
      pattern: /^SBraille-.*-Android\.apk$/i,
      mime: 'application/vnd.android.package-archive',
      fallbackFile: 'SBraille-1.0.6-Android.apk',
    },
    'windows-setup': {
      pattern: /^SBraille-nsis-.*-Windows\.exe$/i,
      mime: 'application/vnd.microsoft.portable-executable',
      fallbackFile: 'SBraille-nsis-1.0.6-Windows.exe',
    },
    'windows-portable': {
      pattern: /^SBraille-portable-.*-Windows\.exe$/i,
      mime: 'application/vnd.microsoft.portable-executable',
      fallbackFile: 'SBraille-portable-1.0.6-Windows.exe',
    },
    'linux-deb': {
      pattern: /^SBraille-.*-Linux\.deb$/i,
      mime: 'application/vnd.debian.binary-package',
      fallbackFile: 'SBraille-1.0.6-Linux.deb',
    },
    'linux-appimage': {
      pattern: /^SBraille-.*-Linux\.AppImage$/i,
      mime: 'application/octet-stream',
      fallbackFile: 'SBraille-1.0.6-Linux.AppImage',
    },
    'macos-dmg': {
      pattern: /^SBraille-.*-macOS\.dmg$/i,
      mime: 'application/x-apple-diskimage',
      fallbackFile: 'SBraille-1.0.6-macOS.dmg',
    },
  } as const;

  type InstallerRouteKind = keyof typeof INSTALLER_ROUTE_SPECS;

  interface ManifestInstallerAsset {
    name: string;
    tag: string;
    downloadUrl: string;
    sizeBytes?: number;
    updatedAt?: string;
    releaseUrl?: string;
  }

  interface CachedInstallerManifest {
    fetchedAt: number;
    tag: string;
    version: string;
    builtAtIso: string;
    releaseUrl: string;
    assets: ManifestInstallerAsset[];
  }

  let cachedInstallerManifest: CachedInstallerManifest | null = null;
  const INSTALLER_MANIFEST_TTL_MS = 60 * 1000;

  const isAllowedInstallerUrl = (rawUrl: string): boolean => {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== 'https:') return false;
      if (
        u.hostname === 'github.com' &&
        u.pathname.startsWith('/sbraille/sbraille.github.io/releases/download/')
      ) {
        return true;
      }
      if (u.hostname === 'release-assets.githubusercontent.com') {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const getLatestInstallerManifest = async (): Promise<CachedInstallerManifest> => {
    if (
      cachedInstallerManifest &&
      Date.now() - cachedInstallerManifest.fetchedAt < INSTALLER_MANIFEST_TTL_MS &&
      cachedInstallerManifest.assets.length > 0
    ) {
      return cachedInstallerManifest;
    }

    const byKind = new Map<InstallerRouteKind, ManifestInstallerAsset>();
    let latestTag = 'v1.0.6';
    const version = '1.0';
    let builtAtIso = '';
    let releaseUrl = 'https://github.com/sbraille/sbraille.github.io/releases/latest';

    const matchKind = (fileName: string): InstallerRouteKind | null => {
      for (const [k, spec] of Object.entries(INSTALLER_ROUTE_SPECS) as Array<
        [InstallerRouteKind, (typeof INSTALLER_ROUTE_SPECS)[InstallerRouteKind]]
      >) {
        if (spec.pattern.test(fileName)) return k;
      }
      return null;
    };

    // 1. Live GitHub Releases list (newest non-draft release that actually contains EACH platform asset)
    try {
      const ghRes = await fetch(
        'https://api.github.com/repos/sbraille/sbraille.github.io/releases?per_page=10',
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'SBraille-App-Server',
          },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (ghRes.ok) {
        const list = (await ghRes.json()) as Array<{
          draft?: boolean;
          prerelease?: boolean;
          tag_name?: string;
          html_url?: string;
          published_at?: string;
          assets?: Array<{
            name?: string;
            browser_download_url?: string;
            size?: number;
            updated_at?: string;
          }>;
        }>;
        if (Array.isArray(list)) {
          const validReleases = list.filter((r) => !r.draft && !r.prerelease);
          for (const rel of validReleases) {
            if (!builtAtIso && rel.tag_name) {
              latestTag = rel.tag_name;
              builtAtIso = rel.published_at || '';
              if (rel.html_url) releaseUrl = rel.html_url;
            }
            if (!Array.isArray(rel.assets)) continue;
            for (const a of rel.assets) {
              if (!a.name || !a.browser_download_url) continue;
              if (!isAllowedInstallerUrl(a.browser_download_url)) continue;
              const k = matchKind(a.name);
              if (!k || byKind.has(k)) continue;
              byKind.set(k, {
                name: a.name,
                tag: rel.tag_name || latestTag,
                downloadUrl: a.browser_download_url,
                sizeBytes: typeof a.size === 'number' ? a.size : undefined,
                updatedAt: a.updated_at || rel.published_at || '',
                releaseUrl: rel.html_url || releaseUrl,
              });
            }
          }
        }
      }
    } catch {
      // Fall through to build-info.json
    }

    // 2. Fill any missing platform slot from live sbraille.github.io/build-info.json
    const fillFromBuildInfoJson = (json: {
      tag?: string;
      builtAtIso?: string;
      releaseUrl?: string;
      assets?: Record<string, { downloadUrl?: string; sizeBytes?: number; updatedAt?: string }>;
    }) => {
      const infoTag = json.tag || latestTag;
      if (!builtAtIso) {
        latestTag = infoTag;
        builtAtIso = json.builtAtIso || '';
        if (json.releaseUrl) releaseUrl = json.releaseUrl;
      }
      if (json.assets && typeof json.assets === 'object') {
        for (const [name, meta] of Object.entries(json.assets)) {
          const k = matchKind(name);
          if (!k || byKind.has(k)) continue;
          const url =
            meta?.downloadUrl ||
            `https://github.com/sbraille/sbraille.github.io/releases/download/${encodeURIComponent(infoTag)}/${encodeURIComponent(name)}`;
          if (!isAllowedInstallerUrl(url)) continue;
          byKind.set(k, {
            name,
            tag: infoTag,
            downloadUrl: url,
            sizeBytes: meta?.sizeBytes,
            updatedAt: meta?.updatedAt || json.builtAtIso || '',
            releaseUrl: json.releaseUrl || releaseUrl,
          });
        }
      }
    };

    try {
      const res = await fetch(`https://sbraille.github.io/build-info.json?t=${Date.now()}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          tag?: string;
          builtAtIso?: string;
          releaseUrl?: string;
          assets?: Record<string, { downloadUrl?: string; sizeBytes?: number; updatedAt?: string }>;
        };
        fillFromBuildInfoJson(json);
      }
    } catch {
      // Fall through to local docs/build-info.json
    }

    // 3. Fill any remaining missing slot from bundled docs/build-info.json
    try {
      const localInfoPath = path.resolve(__dirname, 'docs', 'build-info.json');
      if (fs.existsSync(localInfoPath)) {
        const json = JSON.parse(fs.readFileSync(localInfoPath, 'utf-8')) as {
          tag?: string;
          builtAtIso?: string;
          releaseUrl?: string;
          assets?: Record<string, { downloadUrl?: string; sizeBytes?: number; updatedAt?: string }>;
        };
        fillFromBuildInfoJson(json);
      }
    } catch {
      // Ignore local read error
    }

    const parsedAssets = Array.from(byKind.values());
    const result: CachedInstallerManifest = {
      fetchedAt: Date.now(),
      tag: latestTag,
      version,
      builtAtIso: builtAtIso || '2026-12-28T04:27:43.010Z',
      releaseUrl,
      assets: parsedAssets,
    };
    if (parsedAssets.length > 0) {
      cachedInstallerManifest = result;
    }
    return result;
  };

  app.get('/api/latest-release', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const manifest = await getLatestInstallerManifest();
      res.json(manifest);
    } catch {
      res.status(502).json({ error: 'Unable to fetch latest release info right now.' });
    }
  });

  app.all('/api/download-installer/:kind', async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const kind = String(req.params.kind || '').toLowerCase() as InstallerRouteKind;
    const spec = INSTALLER_ROUTE_SPECS[kind];
    if (!spec) {
      res.status(404).json({ error: 'Unknown installer type.' });
      return;
    }

    try {
      const manifest = await getLatestInstallerManifest();
      const matched = manifest.assets.find((a) => spec.pattern.test(a.name));
      const fileName = (matched?.name || spec.fallbackFile).replace(/[^A-Za-z0-9._-]/g, '_');
      const targetUrl =
        matched?.downloadUrl ||
        `https://github.com/sbraille/sbraille.github.io/releases/download/${encodeURIComponent(manifest.tag || 'v1.0.6')}/${encodeURIComponent(fileName)}`;

      if (!isAllowedInstallerUrl(targetUrl)) {
        res.status(400).json({ error: 'Invalid installer download URL.' });
        return;
      }

      const upstream = await fetch(targetUrl, {
        method: req.method,
        redirect: 'follow',
        headers: { 'User-Agent': 'SBraille-App-Server' },
      });

      if (!upstream.ok || (req.method === 'GET' && !upstream.body)) {
        if (upstream.status === 404) {
          res.status(404).json({ error: `Installer ${fileName} is not available for ${manifest.tag}.` });
          return;
        }
        res.redirect(302, targetUrl);
        return;
      }

      res.setHeader('Content-Type', spec.mime);
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      const len = upstream.headers.get('content-length');
      if (len && /^\d+$/.test(len)) {
        res.setHeader('Content-Length', len);
      } else if (matched?.sizeBytes && matched.sizeBytes > 0) {
        res.setHeader('Content-Length', String(matched.sizeBytes));
      }

      if (req.method === 'HEAD') {
        res.status(200).end();
        return;
      }

      const nodeStream = Readable.fromWeb(upstream.body as unknown as import('stream/web').ReadableStream);
      const cleanup = () => {
        if (!nodeStream.destroyed) nodeStream.destroy();
      };
      req.on('close', cleanup);
      nodeStream.on('error', () => {
        cleanup();
        if (!res.headersSent) {
          res.status(502).json({ error: 'Stream error while downloading installer.' });
        } else {
          res.end();
        }
      });
      res.status(200);
      nodeStream.pipe(res);
    } catch {
      res.status(502).json({ error: 'Could not reach installer download server right now.' });
    }
  });

  // ============================================================================
  // Live /version.json, Public Policy Config & Secure Admin Panel APIs
  // ============================================================================

  app.get('/version.json', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    adminSystemConfig.releaseInfo = getNewestReleaseInfo(adminSystemConfig.releaseInfo);
    res.json(adminSystemConfig.releaseInfo);
  });

  app.get('/api/public-config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    adminSystemConfig.releaseInfo = getNewestReleaseInfo(adminSystemConfig.releaseInfo);
    res.json({
      requireWelcomeScreenGate: adminSystemConfig.requireWelcomeScreenGate,
      alertRecipientEmail: adminSystemConfig.alertRecipientEmail,
      profileTemplates: adminSystemConfig.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES,
      licensing: adminSystemConfig.licensing,
      brailleDefaults: adminSystemConfig.brailleDefaults,
      hardwareDefaults: adminSystemConfig.hardwareDefaults,
      audioAndBroadcast: adminSystemConfig.audioAndBroadcast,
      globalCustomRules: adminSystemConfig.globalCustomRules,
      releaseInfo: adminSystemConfig.releaseInfo,
    });
  });

  // ============================================================================
  // Public User Account System: Username Availability, Math Captcha, Sign Up,
  // Email Confirmation, Username/Password Sign-In, and Pro Upgrade Application
  // ============================================================================

  app.get('/api/user/check-username', (req, res) => {
    const rawUsername = typeof req.query.username === 'string' ? req.query.username : '';
    const excludeUserId = typeof req.query.excludeUserId === 'string' ? req.query.excludeUserId : undefined;
    const normalized = normalizeUsername(rawUsername);

    if (!normalized || normalized.length < 3) {
      res.json({
        available: false,
        normalized,
        message: 'Username must be at least 3 characters (letters, numbers, dots, underscores, or hyphens).',
        suggestions: suggestAvailableUsernames(rawUsername || 'sbraille_user', excludeUserId),
      });
      return;
    }

    const taken = isUsernameTaken(normalized, excludeUserId);
    if (taken) {
      res.json({
        available: false,
        normalized,
        message: `Username "${normalized}" is already taken. Please try another or choose one of the suggestions below.`,
        suggestions: suggestAvailableUsernames(normalized, excludeUserId),
      });
      return;
    }

    res.json({
      available: true,
      normalized,
      message: `Username "${normalized}" is available!`,
      suggestions: [],
    });
  });

  app.get('/api/user/math-challenge', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(createMathChallenge());
  });

  app.post('/api/user/verify-math-challenge', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const challengeToken = typeof req.body?.challengeToken === 'string' ? req.body.challengeToken : '';
    const challengeAnswer = typeof req.body?.challengeAnswer === 'string' ? req.body.challengeAnswer : String(req.body?.challengeAnswer ?? '');
    const check = verifyMathChallenge(challengeToken, challengeAnswer);
    if (!check.valid) {
      res.status(400).json({
        ok: false,
        error: check.error || 'Incorrect answer. Please solve the new math question.',
        newChallenge: createMathChallenge(),
      });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/user/signup', async (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 120) : '';
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username : '';
    const username = normalizeUsername(rawUsername);
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 140) : '';
    const countryCode = typeof req.body?.countryCode === 'string' ? req.body.countryCode.trim().slice(0, 12) : '+92';
    const rawWhatsapp =
      typeof req.body?.whatsappNumber === 'string' ? req.body.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    const accountType =
      typeof req.body?.accountType === 'string' && req.body.accountType.trim()
        ? req.body.accountType.trim().slice(0, 80)
        : 'Individual / Personal';
    const organizationName =
      typeof req.body?.organizationName === 'string' ? req.body.organizationName.trim().slice(0, 140) : '';
    const cityCountry =
      typeof req.body?.cityCountry === 'string' ? req.body.cityCountry.trim().slice(0, 120) : '';
    const messageForShahid =
      typeof req.body?.messageForShahid === 'string' ? req.body.messageForShahid.trim().slice(0, 1000) : '';
    const challengeToken = typeof req.body?.challengeToken === 'string' ? req.body.challengeToken : '';
    const challengeAnswer = typeof req.body?.challengeAnswer === 'string' ? req.body.challengeAnswer : '';

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your Full Name.' });
      return;
    }
    if (!username || username.length < 3) {
      res.status(400).json({
        error: 'Please choose a valid Username (at least 3 characters: letters, numbers, underscores, or dots).',
      });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid E-Mail ID.' });
      return;
    }
    if (!rawWhatsapp || rawWhatsapp.length < 6) {
      res.status(400).json({ error: 'Please enter your WhatsApp number along with your country code.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Password and Retype Password do not match. Please re-enter both carefully.' });
      return;
    }

    const captchaCheck = verifyMathChallenge(challengeToken, challengeAnswer);
    if (!captchaCheck.valid) {
      res.status(400).json({
        error: captchaCheck.error || 'Incorrect mathematical challenge answer.',
        captchaError: true,
        newChallenge: createMathChallenge(),
      });
      return;
    }

    // Check if an unverified user with same email or username is re-submitting signup
    const existingByEmail = registeredUsers.find((u) => u.email.toLowerCase() === email);
    if (existingByEmail && existingByEmail.emailVerified !== false) {
      res.status(409).json({
        error: `An account with email "${email}" is already registered. Please switch to Sign In with your Username and Password.`,
      });
      return;
    }

    if (isUsernameTaken(username, existingByEmail?.id)) {
      res.status(409).json({
        error: `Username "${username}" is already taken. Please check another username.`,
        suggestions: suggestAvailableUsernames(username, existingByEmail?.id),
      });
      return;
    }

    const cleanCode = countryCode.startsWith('+') ? countryCode : `+${countryCode.replace(/[^0-9]/g, '') || '92'}`;
    const fullWhatsapp = `${cleanCode}${rawWhatsapp.replace(/^0+/, '')}`;
    const deviceInfo = parseDeviceAndIpInfo(req, req.body?.deviceInfo);
    const nowIso = new Date().toISOString();
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = scryptHashPassword(password, salt);
    const verificationCode = String(Math.floor(100000 + Math.random() * 900000));

    const templates = adminSystemConfig.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
    const trialTemplate = templates['personal-trial'] || DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];

    let targetUser: RegisteredSBrailleUser;
    if (existingByEmail) {
      existingByEmail.username = username;
      existingByEmail.passwordSalt = salt;
      existingByEmail.passwordHash = passwordHash;
      existingByEmail.emailVerified = false;
      existingByEmail.emailVerificationCode = verificationCode;
      existingByEmail.fullName = fullName;
      existingByEmail.countryCode = cleanCode;
      existingByEmail.whatsappNumber = rawWhatsapp;
      existingByEmail.fullWhatsapp = fullWhatsapp;
      existingByEmail.accountType = accountType;
      existingByEmail.organizationName = organizationName;
      existingByEmail.cityCountry = cityCountry;
      existingByEmail.messageForShahid = messageForShahid;
      existingByEmail.lastActiveAt = nowIso;
      existingByEmail.deviceInfo = deviceInfo;
      targetUser = existingByEmail;
    } else {
      targetUser = {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userToken: `utok_${crypto.randomBytes(24).toString('hex')}`,
        username,
        passwordSalt: salt,
        passwordHash,
        emailVerified: false,
        emailVerificationCode: verificationCode,
        fullName,
        countryCode: cleanCode,
        whatsappNumber: rawWhatsapp,
        fullWhatsapp,
        email,
        accountType,
        organizationName,
        cityCountry,
        messageForShahid,
        requestType: 'try-before-buy',
        status: 'active',
        profileId: 'personal-trial',
        proUpgradeStatus: 'none',
        proUpgradeRequestedAt: null,
        proUpgradeMessage: '',
        durationValue: trialTemplate.defaultDurationValue,
        durationUnit: 'unlimited',
        accessGrantedAt: nowIso,
        accessExpiresAt: null,
        bannedUntil: null,
        banReason: '',
        features: { ...trialTemplate.features },
        limits: { ...trialTemplate.limits },
        createdAt: nowIso,
        lastActiveAt: nowIso,
        totalActiveSeconds: 0,
        sessionCount: 1,
        exportsTodayCount: 0,
        embossPagesTodayCount: 0,
        lastQuotaDate: getCurrentPktDateString(),
        deviceInfo,
        adminNotes: messageForShahid
          ? `Message for Shahid: "${messageForShahid}" (Signed up for Personal Account — awaiting email confirmation)`
          : 'Signed up for SBraille Personal Account (awaiting email confirmation).',
        accessCode: generateEasyAccessCode(username),
      };
      registeredUsers.unshift(targetUser);
    }

    persistUsersStore();

    // Send 6-digit email confirmation code to user and copy to Shahid (rjssz@live.com)
    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const subject = `Confirm your email address for SBraille`;
    const bodyText = [
      `Hello ${fullName},`,
      ``,
      `Thank you for joining SBraille! To finish setting up your free Personal Edition account, please enter the confirmation code below on the SBraille Welcome screen:`,
      ``,
      `• Confirmation code: ${verificationCode}`,
      `• Username: ${username}`,
      `• Account role: ${accountType}`,
      organizationName ? `• Organization: ${organizationName}` : null,
      cityCountry ? `• Location: ${cityCountry}` : null,
      ``,
      `Once confirmed, a short Setup Wizard will guide you through choosing your preferred Braille table, display, and embosser.`,
      ``,
      `If you did not create this account, you can safely ignore this email — no account will be activated without your confirmation.`,
      ``,
      `Warm regards,\nThe SBraille Team`,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    const bodyHtml = buildExecutiveHtmlEmail(
      subject,
      bodyText,
      verificationCode,
      'SBraille Personal Edition',
      'Email Confirmation Code'
    );
    const recipients = Array.from(new Set([email, adminEmail].filter(Boolean)));
    const deliveryResult = await deliverEmailThroughConfiguredProviders({
      recipients,
      adminEmail,
      userEmail: email,
      userFullName: fullName,
      userWhatsapp: fullWhatsapp,
      signCode: verificationCode,
      planName: 'Email Confirmation for Personal Use Only Account',
      subject,
      bodyText,
      bodyHtml,
      eventType: 'email-verification',
    });

    const alertRecord: AdminEmailAlertRecord = {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      toEmail: adminEmail,
      ccEmail: email,
      recipientList: recipients,
      eventType: 'email-verification',
      subject,
      bodyText,
      bodyHtml,
      providerUsed: deliveryResult.providerUsed,
      userId: targetUser.id,
      userFullName: fullName,
      userEmail: email,
      userWhatsapp: fullWhatsapp,
      requestType: targetUser.requestType,
      ipAddress: deviceInfo.ipAddress,
      deviceSummary: `${deviceInfo.platformOs} • ${deviceInfo.browserName}`,
      createdAt: nowIso,
      deliveryStatus: deliveryResult.deliveryStatus,
      deliveryDetail: deliveryResult.deliveryDetail,
    };
    emailAlertOutbox.unshift(alertRecord);
    if (emailAlertOutbox.length > 200) emailAlertOutbox.length = 200;
    persistEmailAlertsOutbox();

    appendAdminAudit(
      username,
      'User Signed Up — Email Confirmation Code Sent',
      `${fullName} (@${username}, ${email}, ${fullWhatsapp}) submitted Sign-Up form. Verification code dispatched via ${deliveryResult.providerUsed}.`,
      'success'
    );

    const providerStatus = getEmailProviderConfigStatus();
    const isExternalProviderLive =
      providerStatus.brevoConfigured ||
      providerStatus.smtpConfigured ||
      providerStatus.resendConfigured ||
      providerStatus.webhookConfigured;

    res.json({
      ok: true,
      requiresEmailConfirmation: true,
      username: targetUser.username,
      email: targetUser.email,
      fullName: targetUser.fullName,
      vaultBackupUser: targetUser,
      deliveryStatus: deliveryResult.deliveryStatus,
      deliveryDetail: deliveryResult.deliveryDetail,
      providerUsed: deliveryResult.providerUsed,
      // Provide direct confirmation code fallback when no external SMTP/Resend relay is configured OR when external delivery was queued
      verificationCodePreview:
        !isExternalProviderLive || deliveryResult.deliveryStatus !== 'dispatched'
          ? verificationCode
          : undefined,
    });
  });

  app.post('/api/user/confirm-email', async (req, res) => {
    const emailOrUsername =
      typeof req.body?.emailOrUsername === 'string' ? req.body.emailOrUsername.trim().toLowerCase() : '';
    const code = typeof req.body?.verificationCode === 'string' ? req.body.verificationCode.trim() : '';

    if (!emailOrUsername || !code) {
      res.status(400).json({ error: 'Please enter your 6-digit email confirmation code.' });
      return;
    }

    if (Array.isArray(req.body?.cachedAccountVault)) {
      mergeUsersFromClientVault(req.body.cachedAccountVault, false);
    }

    const user = registeredUsers.find(
      (u) =>
        u.email.toLowerCase() === emailOrUsername ||
        (typeof u.username === 'string' && normalizeUsername(u.username) === normalizeUsername(emailOrUsername))
    );

    if (!user) {
      res.status(404).json({ error: 'Account not found. Please sign up first.' });
      return;
    }

    if (user.emailVerified && !user.emailVerificationCode) {
      res.json({
        ok: true,
        user: sanitizeUserForClient(user),
        userToken: user.userToken,
        ...issueSignedLicensePass(user),
      });
      return;
    }

    if (!user.emailVerificationCode || user.emailVerificationCode.trim() !== code) {
      res.status(400).json({
        error: 'Invalid confirmation code. Please check the 6-digit code sent to your email and try again.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    user.emailVerified = true;
    user.emailVerificationCode = '';
    user.status = 'active';
    user.lastActiveAt = nowIso;
    user.adminNotes = user.messageForShahid
      ? `Email Confirmed. Message for Shahid: "${user.messageForShahid}"`
      : 'Email Confirmed — Personal Use Only (Free Lifetime) account active.';
    persistUsersStore();

    const alertRecord = await dispatchEmailAlertToAdmin(user);
    appendAdminAudit(
      user.username || user.email,
      'User Confirmed Email & Activated Personal Account',
      `${user.fullName} (@${user.username}, ${user.email}) confirmed email and activated Personal Use Only account. Notification sent to ${alertRecord.toEmail}.`,
      'success'
    );

    res.json({
      ok: true,
      user: sanitizeUserForClient(user),
      vaultBackupUser: user,
      userToken: user.userToken,
      ...issueSignedLicensePass(user),
    });
  });

  app.post('/api/user/resend-confirmation', async (req, res) => {
    const emailOrUsername =
      typeof req.body?.emailOrUsername === 'string' ? req.body.emailOrUsername.trim().toLowerCase() : '';
    const user = registeredUsers.find(
      (u) =>
        u.email.toLowerCase() === emailOrUsername ||
        (typeof u.username === 'string' && normalizeUsername(u.username) === normalizeUsername(emailOrUsername))
    );
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const newCode = String(Math.floor(100000 + Math.random() * 900000));
    const nowIso = new Date().toISOString();
    user.emailVerificationCode = newCode;
    persistUsersStore();

    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const subject = `Your new SBraille confirmation code`;
    const bodyText = [
      `Hello ${user.fullName},`,
      ``,
      `Here is the new confirmation code you requested to activate your SBraille account:`,
      ``,
      `• Confirmation code: ${newCode}`,
      `• Username: ${user.username}`,
      ``,
      `Please enter this code on the SBraille Welcome screen to finish setting up your account. If you did not request a new code, you can safely ignore this email.`,
      ``,
      `Warm regards,\nThe SBraille Team`,
    ].join('\n');
    const bodyHtml = buildExecutiveHtmlEmail(
      subject,
      bodyText,
      newCode,
      'SBraille Personal Edition',
      'New Confirmation Code'
    );
    const recipients = Array.from(new Set([user.email, adminEmail].filter(Boolean)));

    const deliveryResult = await deliverEmailThroughConfiguredProviders({
      recipients,
      adminEmail,
      userEmail: user.email,
      userFullName: user.fullName,
      userWhatsapp: user.fullWhatsapp,
      signCode: newCode,
      planName: 'Email Confirmation Code',
      subject,
      bodyText,
      bodyHtml,
      eventType: 'email-verification',
    });

    const alertRecord: AdminEmailAlertRecord = {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      toEmail: adminEmail,
      ccEmail: user.email,
      recipientList: recipients,
      eventType: 'email-verification',
      subject,
      bodyText,
      bodyHtml,
      providerUsed: deliveryResult.providerUsed,
      userId: user.id,
      userFullName: user.fullName,
      userEmail: user.email,
      userWhatsapp: user.fullWhatsapp,
      requestType: user.requestType,
      ipAddress: user.deviceInfo?.ipAddress || 'Welcome Screen',
      deviceSummary: `${user.deviceInfo?.platformOs || 'Desktop'} • ${user.deviceInfo?.browserName || 'Browser'}`,
      createdAt: nowIso,
      deliveryStatus: deliveryResult.deliveryStatus,
      deliveryDetail: deliveryResult.deliveryDetail,
    };
    emailAlertOutbox.unshift(alertRecord);
    if (emailAlertOutbox.length > 200) emailAlertOutbox.length = 200;
    persistEmailAlertsOutbox();

    appendAdminAudit(
      user.username || user.email,
      'Re-Sent 6-Digit Email Confirmation Code',
      `Re-sent confirmation code to ${user.email} & ${adminEmail} via ${deliveryResult.providerUsed}.`,
      'success'
    );

    const providerStatus = getEmailProviderConfigStatus();
    const isExternalProviderLive =
      providerStatus.brevoConfigured ||
      providerStatus.smtpConfigured ||
      providerStatus.resendConfigured ||
      providerStatus.webhookConfigured;

    res.json({
      ok: true,
      email: user.email,
      verificationCodePreview:
        !isExternalProviderLive || deliveryResult.deliveryStatus !== 'dispatched'
          ? newCode
          : undefined,
      deliveryStatus: deliveryResult.deliveryStatus,
      deliveryDetail: deliveryResult.deliveryDetail,
    });
  });

  app.post('/api/user/forgot-password', async (req, res) => {
    const rawIdentifier =
      typeof req.body?.emailOrUsername === 'string'
        ? req.body.emailOrUsername.trim().slice(0, 140)
        : '';
    const challengeToken = typeof req.body?.challengeToken === 'string' ? req.body.challengeToken : '';
    const challengeAnswer = typeof req.body?.challengeAnswer === 'string' ? req.body.challengeAnswer : '';

    if (!rawIdentifier) {
      res.status(400).json({ error: 'Please enter your registered Username or E-Mail address.' });
      return;
    }

    const captchaCheck = verifyMathChallenge(challengeToken, challengeAnswer);
    if (!captchaCheck.valid) {
      res.status(400).json({
        error: captchaCheck.error || 'Incorrect mathematical challenge answer.',
        captchaError: true,
        newChallenge: createMathChallenge(),
      });
      return;
    }

    const normEmail = rawIdentifier.toLowerCase();
    const normUser = normalizeUsername(rawIdentifier);
    const matchedUser = registeredUsers.find(
      (u) =>
        u.email.toLowerCase() === normEmail ||
        (typeof u.username === 'string' && normalizeUsername(u.username) === normUser)
    );

    const providerStatus = getEmailProviderConfigStatus();
    const isExternalProviderLive =
      providerStatus.brevoConfigured ||
      providerStatus.smtpConfigured ||
      providerStatus.resendConfigured ||
      providerStatus.webhookConfigured;

    // Generic response prevents account enumeration
    const genericMsg =
      'If an SBraille account matches that email or username, we have sent a 6-digit password reset code to its registered email address. The code is valid for 20 minutes.';

    if (!matchedUser) {
      res.json({
        ok: true,
        message: genericMsg,
        emailConfigured: isExternalProviderLive,
        newChallenge: createMathChallenge(),
      });
      return;
    }

    const resetCode = String(crypto.randomInt(100000, 1000000));
    const resetSalt = crypto.randomBytes(16).toString('hex');
    matchedUser.passwordResetCodeSalt = resetSalt;
    matchedUser.passwordResetCodeHash = scryptHashPassword(resetCode, resetSalt);
    matchedUser.passwordResetExpiresAt = new Date(Date.now() + 20 * 60 * 1000).toISOString();
    matchedUser.passwordResetAttempts = 0;
    persistUsersStore();

    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const subject = `Reset your SBraille password`;
    const bodyText = [
      `Hi ${matchedUser.fullName},`,
      `Assalam-o-Alaikum,`,
      ``,
      `Someone asked to reset the password for your SBraille account (@${matchedUser.username || matchedUser.email}). Enter the 6-digit code below on the Forgot Password screen to choose a new password:`,
      ``,
      `• Reset code: ${resetCode}`,
      `• Valid for: 20 minutes`,
      ``,
      `If this wasn't you, no worries — you can safely ignore this email and your password will stay exactly the same.`,
      ``,
      `Warm regards,\nShahid Sohail Zafar & the SBraille Team`,
    ].join('\n');
    const bodyHtml = buildExecutiveHtmlEmail(
      subject,
      bodyText,
      resetCode,
      `Password reset for @${matchedUser.username || matchedUser.email}`,
      '6-Digit Password Reset Code'
    );

    const deliveryResult = await deliverEmailThroughConfiguredProviders({
      recipients: [matchedUser.email],
      adminEmail,
      userEmail: matchedUser.email,
      userFullName: matchedUser.fullName,
      userWhatsapp: matchedUser.fullWhatsapp,
      signCode: 'RESET',
      planName: 'Password Reset Code',
      subject,
      bodyText,
      bodyHtml,
      eventType: 'email-verification',
    });

    appendAdminAudit(
      matchedUser.username || matchedUser.email,
      'Password Reset Code Requested',
      `Issued 6-digit reset code for ${matchedUser.email} via ${deliveryResult.providerUsed} (${deliveryResult.deliveryStatus}).`,
      'warning'
    );

    res.json({
      ok: true,
      message:
        deliveryResult.deliveryStatus === 'dispatched'
          ? genericMsg
          : `${genericMsg} If the email does not arrive, please contact support on WhatsApp (+92 300 5155202).`,
      emailConfigured: isExternalProviderLive && deliveryResult.deliveryStatus === 'dispatched',
      newChallenge: createMathChallenge(),
    });
  });

  app.post('/api/user/reset-password', async (req, res) => {
    const rawIdentifier =
      typeof req.body?.emailOrUsername === 'string'
        ? req.body.emailOrUsername.trim().slice(0, 140)
        : '';
    const resetCode =
      typeof req.body?.resetCode === 'string'
        ? req.body.resetCode.replace(/[^0-9]/g, '').slice(0, 6)
        : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!rawIdentifier || resetCode.length !== 6) {
      res.status(400).json({ error: 'Please enter your email or username and the 6-digit reset code.' });
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Your new password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'New Password and Confirm Password do not match.' });
      return;
    }

    const normEmail = rawIdentifier.toLowerCase();
    const normUser = normalizeUsername(rawIdentifier);
    const matchedUser = registeredUsers.find(
      (u) =>
        u.email.toLowerCase() === normEmail ||
        (typeof u.username === 'string' && normalizeUsername(u.username) === normUser)
    );

    if (
      !matchedUser ||
      !matchedUser.passwordResetCodeHash ||
      !matchedUser.passwordResetCodeSalt ||
      !matchedUser.passwordResetExpiresAt
    ) {
      res.status(400).json({ error: 'Invalid or expired reset code. Please request a new code.' });
      return;
    }

    const expiresMs = new Date(matchedUser.passwordResetExpiresAt).getTime();
    if (!Number.isFinite(expiresMs) || expiresMs < Date.now()) {
      delete matchedUser.passwordResetCodeHash;
      delete matchedUser.passwordResetCodeSalt;
      matchedUser.passwordResetExpiresAt = null;
      matchedUser.passwordResetAttempts = 0;
      persistUsersStore();
      res.status(400).json({ error: 'This reset code has expired. Please request a new 6-digit code.' });
      return;
    }

    const attempts = Number(matchedUser.passwordResetAttempts) || 0;
    if (attempts >= 5) {
      delete matchedUser.passwordResetCodeHash;
      delete matchedUser.passwordResetCodeSalt;
      matchedUser.passwordResetExpiresAt = null;
      matchedUser.passwordResetAttempts = 0;
      persistUsersStore();
      res.status(429).json({ error: 'Too many incorrect attempts. Please request a new reset code.' });
      return;
    }

    const codeValid = verifyScryptPassword(
      resetCode,
      matchedUser.passwordResetCodeSalt,
      matchedUser.passwordResetCodeHash
    );
    if (!codeValid) {
      matchedUser.passwordResetAttempts = attempts + 1;
      persistUsersStore();
      res.status(400).json({ error: 'Incorrect 6-digit reset code. Please check your email and try again.' });
      return;
    }

    const newSalt = crypto.randomBytes(16).toString('hex');
    matchedUser.passwordSalt = newSalt;
    matchedUser.passwordHash = scryptHashPassword(newPassword, newSalt);
    // Rotate session token so any previous stolen sessions are invalidated immediately
    matchedUser.userToken = generateSecureUserToken();
    delete matchedUser.passwordResetCodeHash;
    delete matchedUser.passwordResetCodeSalt;
    matchedUser.passwordResetExpiresAt = null;
    matchedUser.passwordResetAttempts = 0;
    matchedUser.lastActiveAt = new Date().toISOString();

    if (matchedUser.isMasterAccount && claimedAdminCredential) {
      claimedAdminCredential = {
        ...claimedAdminCredential,
        salt: newSalt,
        hashHex: matchedUser.passwordHash,
      };
      persistClaimedAdminCredential(claimedAdminCredential);
    }

    persistUsersStore();

    // Send a calm security confirmation email so the user knows their password changed
    try {
      const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
      const nowPkt = formatPktTimestampForEmail(new Date().toISOString());
      const changedSubject = `Your SBraille password has been updated`;
      const changedText = [
        `Hello ${matchedUser.fullName},`,
        ``,
        `This is a quick note to let you know that the password for your SBraille account (${matchedUser.username || matchedUser.email}) was successfully updated on ${nowPkt}.`,
        ``,
        `To keep your account safe, any older signed-in sessions have been signed out. You can sign in right away with your new password.`,
        ``,
        `If you did not make this change, please contact the SBraille Team right away by replying to this email or messaging us on WhatsApp at +92 300 5155202.`,
        ``,
        `Warm regards,\nThe SBraille Team`,
      ].join('\n');
      const changedHtml = buildExecutiveHtmlEmail(changedSubject, changedText);
      await deliverEmailThroughConfiguredProviders({
        recipients: [matchedUser.email],
        adminEmail,
        userEmail: matchedUser.email,
        userFullName: matchedUser.fullName,
        userWhatsapp: matchedUser.fullWhatsapp,
        planName: 'Password Updated',
        subject: changedSubject,
        bodyText: changedText,
        bodyHtml: changedHtml,
        eventType: 'email-verification',
      });
    } catch {
      // Never block a completed password reset if notification delivery is unavailable
    }

    appendAdminAudit(
      matchedUser.username || matchedUser.email,
      'User Reset Password via Email Code',
      `Password reset completed for @${matchedUser.username || matchedUser.email}. Previous session tokens rotated.`,
      'success'
    );

    res.json({
      ok: true,
      message: 'Your password has been reset successfully. Please sign in with your new password.',
    });
  });

  app.post('/api/user/login', async (req, res) => {
    const rawIdentifier =
      typeof req.body?.usernameOrEmail === 'string'
        ? req.body.usernameOrEmail.trim()
        : typeof req.body?.username === 'string'
        ? req.body.username.trim()
        : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawIdentifier || !password) {
      res.status(400).json({ error: 'Please enter both your Username (or E-Mail) and Password.' });
      return;
    }

    const deviceInfo = parseDeviceAndIpInfo(req, req.body?.deviceInfo);
    const nowIso = new Date().toISOString();
    const normIdentifier = rawIdentifier.toLowerCase();
    const normUser = normalizeUsername(rawIdentifier);

    // Security: Do not merge unauthenticated client-supplied account vaults on login.

    // Ensure owner account exists
    let masterUser = registeredUsers.find((u) => u.id === MASTER_USER_ID || u.isMasterAccount === true);
    if (!masterUser) {
      masterUser = buildMasterUserRecord();
      registeredUsers.unshift(masterUser);
    }

    const matchedUser = registeredUsers.find(
      (u) =>
        (typeof u.username === 'string' && normalizeUsername(u.username) === normUser) ||
        u.email.toLowerCase() === normIdentifier
    );

    if (!matchedUser) {
      res.status(401).json({
        error: 'Invalid username or password. Please check your credentials or Sign Up for a new SBraille account.',
      });
      return;
    }

    let passwordValid = false;
    if (matchedUser.passwordSalt && matchedUser.passwordHash) {
      passwordValid = verifyScryptPassword(password, matchedUser.passwordSalt, matchedUser.passwordHash);
    }
    // If owner account, also accept claimedAdminCredential password if rotated in Admin Panel
    if (!passwordValid && matchedUser.isMasterAccount && claimedAdminCredential) {
      passwordValid = verifyScryptPassword(password, claimedAdminCredential.salt, claimedAdminCredential.hashHex);
    }

    if (!passwordValid) {
      appendAdminAudit(
        matchedUser.username || matchedUser.email,
        'Failed User Sign-In Attempt',
        `Incorrect password entered for @${matchedUser.username || matchedUser.email} from IP ${deviceInfo.ipAddress}.`,
        'warning'
      );
      res.status(401).json({
        error: 'Invalid username or password. Please verify your password and try again.',
      });
      return;
    }

    refreshUserComputedStatus(matchedUser);

    if (matchedUser.status === 'banned') {
      res.status(403).json({
        error: `Your account is temporarily suspended until ${matchedUser.bannedUntil}. ${matchedUser.banReason || ''}`,
      });
      return;
    }

    if (matchedUser.emailVerified === false && !matchedUser.isMasterAccount) {
      if (!matchedUser.emailVerificationCode) {
        matchedUser.emailVerificationCode = String(Math.floor(100000 + Math.random() * 900000));
        persistUsersStore();
      }
      const providerStatus = getEmailProviderConfigStatus();
      const isExternalProviderLive =
        providerStatus.brevoConfigured ||
        providerStatus.smtpConfigured ||
        providerStatus.resendConfigured ||
        providerStatus.webhookConfigured;

      res.status(403).json({
        requiresEmailConfirmation: true,
        username: matchedUser.username,
        email: matchedUser.email,
        fullName: matchedUser.fullName,
        verificationCodePreview: isExternalProviderLive ? undefined : matchedUser.emailVerificationCode,
        error: 'Please confirm your email address with the 6-digit verification code to activate your Personal Account.',
      });
      return;
    }

    matchedUser.lastActiveAt = nowIso;
    matchedUser.sessionCount = (matchedUser.sessionCount || 1) + 1;
    matchedUser.deviceInfo = deviceInfo;
    persistUsersStore();

    appendAdminAudit(
      matchedUser.username || matchedUser.email,
      'User Signed In with Username & Password',
      `${matchedUser.fullName} (@${matchedUser.username}) signed in from IP ${deviceInfo.ipAddress} (${deviceInfo.platformOs} / ${deviceInfo.browserName}).`,
      'success'
    );

    const adminSession = matchedUser.isMasterAccount
      ? createAdminSessionToken(matchedUser.username || OWNER_DEFAULT_USERNAME)
      : null;

    res.json({
      ok: true,
      user: sanitizeUserForClient(matchedUser),
      userToken: matchedUser.userToken,
      ...issueSignedLicensePass(matchedUser),
      ...(adminSession
        ? {
            adminToken: adminSession.token,
            adminUsername: matchedUser.username || OWNER_DEFAULT_USERNAME,
            adminExpiresAt: adminSession.expiresAt,
          }
        : {}),
    });
  });

  /**
   * Permanent Firebase Auth Sign-In (Google, Email/Password, and Passwordless Email Link).
   * Verifies Firebase ID token cryptographically (zero IAM required) and syncs with Firestore Cloud Library.
   */
  app.post('/api/user/firebase-login', async (req, res) => {
    const authHeader = req.headers.authorization;
    const headerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
    const idToken = headerToken || (typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '');

    if (!idToken) {
      res.status(401).json({ error: 'Missing sign-in token. Please try signing in again.' });
      return;
    }

    let decoded;
    try {
      decoded = await firebaseAdminAuth.verifyIdToken(idToken);
    } catch {
      res.status(401).json({ error: 'Your sign-in session could not be verified or has expired. Please try again.' });
      return;
    }

    const verifiedEmail = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';
    if (!verifiedEmail || decoded.email_verified !== true) {
      res.status(403).json({
        requiresEmailVerification: true,
        error: 'Please verify your email address using the link sent to your inbox before signing in.',
      });
      return;
    }

    const signInProviderRaw = String(decoded.firebase?.sign_in_provider || 'firebase');
    const providerLabel =
      signInProviderRaw === 'google.com'
        ? 'Google'
        : signInProviderRaw === 'password'
        ? 'Email & Password'
        : signInProviderRaw === 'emailLink'
        ? 'Passwordless Email Link'
        : 'Firebase Cloud Account';

    const nowIso = new Date().toISOString();
    const deviceInfo = parseDeviceAndIpInfo(req, req.body?.deviceInfo);
    const displayName =
      (typeof decoded.name === 'string' && decoded.name.trim()) ||
      verifiedEmail.split('@')[0] ||
      'SBraille User';

    const rawSignupProfile =
      req.body?.signupProfile && typeof req.body.signupProfile === 'object'
        ? (req.body.signupProfile as Record<string, unknown>)
        : null;
    const sanitizeGender = (v: unknown): string => {
      const s = typeof v === 'string' ? v.trim() : '';
      return ['Male', 'Female', 'Non-binary'].includes(s) ? s : '';
    };
    const sanitizeDob = (v: unknown): string => {
      const s = typeof v === 'string' ? v.trim() : '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
      const dt = new Date(`${s}T00:00:00Z`);
      if (Number.isNaN(dt.getTime())) return '';
      const year = dt.getUTCFullYear();
      const nowYear = new Date().getUTCFullYear();
      if (year < 1900 || year > nowYear) return '';
      if (dt.getTime() > Date.now()) return '';
      return s;
    };
    const profileFullName =
      rawSignupProfile && typeof rawSignupProfile.fullName === 'string' && rawSignupProfile.fullName.trim().length >= 2
        ? rawSignupProfile.fullName.trim().slice(0, 120)
        : displayName.slice(0, 120);
    const profileCountryCode =
      rawSignupProfile && typeof rawSignupProfile.countryCode === 'string' && rawSignupProfile.countryCode.trim()
        ? rawSignupProfile.countryCode.trim().slice(0, 10)
        : '+92';
    const profileWaDigits =
      rawSignupProfile && typeof rawSignupProfile.whatsappNumber === 'string'
        ? rawSignupProfile.whatsappNumber.replace(/[^\d+]/g, '').slice(0, 24)
        : '';
    const profileFullWhatsapp =
      profileWaDigits.length >= 6
        ? profileWaDigits.startsWith('+')
          ? profileWaDigits
          : `${profileCountryCode.replace(/[^\d+]/g, '')}${profileWaDigits.replace(/^0+/, '')}`
        : '';
    const profileGender = rawSignupProfile ? sanitizeGender(rawSignupProfile.gender) : '';
    const profileDob = rawSignupProfile ? sanitizeDob(rawSignupProfile.dateOfBirth) : '';
    const profileCity =
      rawSignupProfile && typeof rawSignupProfile.city === 'string'
        ? rawSignupProfile.city.trim().slice(0, 80)
        : '';
    const profileCountry =
      rawSignupProfile && typeof rawSignupProfile.country === 'string'
        ? rawSignupProfile.country.trim().slice(0, 80)
        : '';
    const profileCityCountry =
      [profileCity, profileCountry].filter(Boolean).join(', ') ||
      (rawSignupProfile && typeof rawSignupProfile.cityCountry === 'string'
        ? rawSignupProfile.cityCountry.trim().slice(0, 120)
        : '');
    const profileAccountType =
      rawSignupProfile && typeof rawSignupProfile.accountType === 'string' && rawSignupProfile.accountType.trim()
        ? rawSignupProfile.accountType.trim().slice(0, 80)
        : 'Individual / Personal';
    const profileOrgName =
      rawSignupProfile && typeof rawSignupProfile.organizationName === 'string'
        ? rawSignupProfile.organizationName.trim().slice(0, 140)
        : '';

    let isNewFirebaseUser = false;
    let matchedUser = registeredUsers.find(
      (u) => u.email.toLowerCase() === verifiedEmail
    );

    if (!matchedUser) {
      isNewFirebaseUser = true;
      const trialTemplate =
        adminSystemConfig.profileTemplates['personal-trial'] ||
        DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];
      const preferredUsername =
        rawSignupProfile && typeof rawSignupProfile.username === 'string' && rawSignupProfile.username.trim().length >= 3
          ? normalizeUsername(rawSignupProfile.username)
          : '';
      const baseUsername =
        preferredUsername ||
        normalizeUsername(verifiedEmail.split('@')[0] || profileFullName || 'user') ||
        'user';
      let uniqueUsername = baseUsername;
      if (isUsernameTaken(uniqueUsername, undefined, registeredUsers)) {
        const suggested = suggestAvailableUsernames(uniqueUsername, undefined, registeredUsers)[0];
        uniqueUsername = suggested || `${baseUsername}_${Date.now().toString().slice(-4)}`;
      }
      const randomSalt = crypto.randomBytes(16).toString('hex');
      const randomSecretHash = scryptHashPassword(crypto.randomBytes(32).toString('hex'), randomSalt);

      matchedUser = {
        id: `usr-fb-${decoded.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)}`,
        userToken: generateSecureUserToken(),
        username: uniqueUsername,
        passwordSalt: randomSalt,
        passwordHash: randomSecretHash,
        emailVerified: true,
        fullName: profileFullName,
        countryCode: profileCountryCode,
        whatsappNumber: profileWaDigits.length >= 6 ? profileWaDigits : '',
        fullWhatsapp: profileFullWhatsapp,
        email: verifiedEmail,
        accountType: profileAccountType,
        organizationName: profileOrgName,
        gender: profileGender,
        dateOfBirth: profileDob,
        city: profileCity,
        country: profileCountry,
        cityCountry: profileCityCountry,
        messageForShahid: '',
        requestType: 'try-before-buy',
        status: 'active',
        profileId: 'personal-trial',
        proUpgradeStatus: 'none',
        proUpgradeRequestedAt: null,
        proUpgradeMessage: '',
        durationValue: trialTemplate.defaultDurationValue,
        durationUnit: 'unlimited',
        accessGrantedAt: nowIso,
        accessExpiresAt: null,
        bannedUntil: null,
        banReason: '',
        features: { ...trialTemplate.features },
        limits: { ...trialTemplate.limits },
        createdAt: nowIso,
        lastActiveAt: nowIso,
        totalActiveSeconds: 0,
        sessionCount: 1,
        exportsTodayCount: 0,
        embossPagesTodayCount: 0,
        lastQuotaDate: getCurrentPktDateString(),
        deviceInfo,
        adminNotes: `Signed in via verified ${providerLabel} (permanent Firebase Cloud account).`,
        accessCode: generateEasyAccessCode(uniqueUsername),
      };
      registeredUsers.unshift(matchedUser);
    } else {
      matchedUser.emailVerified = true;
      matchedUser.lastActiveAt = nowIso;
      matchedUser.sessionCount = (matchedUser.sessionCount || 1) + 1;
      matchedUser.deviceInfo = deviceInfo;
      if (!matchedUser.userToken || matchedUser.userToken.length < 20) {
        matchedUser.userToken = generateSecureUserToken();
      }
      if (!matchedUser.fullName && profileFullName) {
        matchedUser.fullName = profileFullName;
      }
      // Fill any missing profile fields if the user just finished a signup form
      if (rawSignupProfile) {
        if (!matchedUser.whatsappNumber && profileWaDigits.length >= 6) {
          matchedUser.countryCode = profileCountryCode;
          matchedUser.whatsappNumber = profileWaDigits;
          matchedUser.fullWhatsapp = profileFullWhatsapp;
        }
        if (!matchedUser.gender && profileGender) matchedUser.gender = profileGender;
        if (!matchedUser.dateOfBirth && profileDob) matchedUser.dateOfBirth = profileDob;
        if (!matchedUser.city && profileCity) matchedUser.city = profileCity;
        if (!matchedUser.country && profileCountry) matchedUser.country = profileCountry;
        if (!matchedUser.cityCountry && profileCityCountry) matchedUser.cityCountry = profileCityCountry;
        if (!matchedUser.organizationName && profileOrgName) matchedUser.organizationName = profileOrgName;
      }
    }

    refreshUserComputedStatus(matchedUser);

    if (matchedUser.status === 'banned') {
      res.status(403).json({
        error: `Your account is temporarily suspended until ${matchedUser.bannedUntil}. ${matchedUser.banReason || ''}`,
      });
      return;
    }

    persistUsersStore();

    if (isNewFirebaseUser) {
      void dispatchEmailAlertToAdmin(matchedUser).catch(() => {});
    }

    appendAdminAudit(
      matchedUser.username || verifiedEmail,
      `User Signed In with ${providerLabel}`,
      `${matchedUser.fullName} (${verifiedEmail}) signed in via verified ${providerLabel} from IP ${deviceInfo.ipAddress}.`,
      'success'
    );

    const adminSession = matchedUser.isMasterAccount
      ? createAdminSessionToken(matchedUser.username || OWNER_DEFAULT_USERNAME)
      : null;

    res.json({
      ok: true,
      user: sanitizeUserForClient(matchedUser),
      userToken: matchedUser.userToken,
      ...issueSignedLicensePass(matchedUser),
      ...(adminSession
        ? {
            adminToken: adminSession.token,
            adminUsername: matchedUser.username || OWNER_DEFAULT_USERNAME,
            adminExpiresAt: adminSession.expiresAt,
          }
        : {}),
    });
  });

  app.post('/api/user/apply-pro-upgrade', async (req, res) => {
    const userToken = typeof req.body?.userToken === 'string' ? req.body.userToken.trim() : '';
    if (!userToken) {
      res.status(401).json({ error: 'Please sign in to your SBraille account first.' });
      return;
    }

    const requestedPlanLabel =
      typeof req.body?.requestedPlanLabel === 'string' ? req.body.requestedPlanLabel.trim().slice(0, 140) : '';
    const isOneDayTrialRequest =
      req.body?.claimOneDayTrial === true ||
      /1-day\s*full\s*pro\s*trial|complimentary\s*1-day|trial-1-day/i.test(requestedPlanLabel);

    if (isOneDayTrialRequest) {
      // Strictly match authenticated session token before any cachedUser restore fallback
      const strictUser = registeredUsers.find((u) => u.userToken === userToken);
      if (!strictUser) {
        res.status(401).json({ error: 'Please sign in again to activate your 1-day Pro trial.' });
        return;
      }
      const trialOutcome = await activateOneDayTrialForUser(strictUser, 'whatsapp');
      if (!trialOutcome.ok) {
        res.status(trialOutcome.status).json({
          error: trialOutcome.error,
          alreadyClaimed: Boolean(trialOutcome.alreadyClaimed),
          user: sanitizeUserForClient(strictUser),
        });
        return;
      }
      res.json({
        ok: true,
        trialActivated: true,
        user: sanitizeUserForClient(strictUser),
        expiresAt: trialOutcome.expiresAt,
        whatsappUrl: trialOutcome.whatsappUrl,
        message: `Your complimentary 1-Day Full Pro Trial is now active until ${formatPktTimestampForEmail(trialOutcome.expiresAt)} PKT!`,
      });
      return;
    }

    const user = findOrRestoreUserFromRequest(userToken, req.body?.cachedUser);
    if (!user) {
      res.status(404).json({ error: 'User session not found. Please sign in again.' });
      return;
    }

    const upgradeMessage =
      typeof req.body?.proUpgradeMessage === 'string' ? req.body.proUpgradeMessage.trim().slice(0, 1000) : '';
    const organizationName =
      typeof req.body?.organizationName === 'string' && req.body.organizationName.trim()
        ? req.body.organizationName.trim().slice(0, 140)
        : user.organizationName || '';
    const accountType =
      typeof req.body?.accountType === 'string' && req.body.accountType.trim()
        ? req.body.accountType.trim().slice(0, 80)
        : user.accountType || 'Individual / Personal';
    const allowedRequestPlans: InstitutionalLicensePlan[] = [
      'Personal Pro Plan (PKR 50,000/yr)',
      'NGO Plan — Organizations for the Blind (PKR 100,000/yr)',
      'Commercial Market Plan (PKR 150,000/yr)',
      'Pay-As-You-Go Book Conversion',
      'International Custom Quote',
      'School / Institute',
      'University / College',
      'Bank / Enterprise',
      'Braille Press',
    ];
    const requestedOrganizationPlan: InstitutionalLicensePlan | undefined = allowedRequestPlans.includes(
      req.body?.organizationPlan
    )
      ? req.body.organizationPlan
      : undefined;
    const requestedSeats = Math.max(1, Math.min(200, Number(req.body?.requestedSeats) || 1));

    const nowIso = new Date().toISOString();
    user.proUpgradeStatus = 'pending';
    user.proUpgradeRequestedAt = nowIso;
    const combinedMessage = [
      requestedPlanLabel ? `Selected Plan: ${requestedPlanLabel}${requestedSeats > 1 ? ` (${requestedSeats} seats)` : ''}` : '',
      upgradeMessage,
    ]
      .filter(Boolean)
      .join(' — ')
      .slice(0, 1000);
    user.proUpgradeMessage = combinedMessage;
    user.organizationName = organizationName;
    user.accountType = accountType;
    if (requestedOrganizationPlan) {
      user.organizationPlan = requestedOrganizationPlan;
    }
    if (requestedSeats > 1 || requestedOrganizationPlan) {
      user.organizationMaxSeats = requestedSeats;
    }
    user.requestType = 'ask-to-join';
    user.lastActiveAt = nowIso;
    if (!String(user.adminNotes || '').includes('[Pro Upgrade Requested]')) {
      user.adminNotes = `[Pro Upgrade Requested on ${formatPktTimestampForEmail(nowIso)}] ${
        combinedMessage ? `Note: "${combinedMessage}" | ` : ''
      }${user.adminNotes || ''}`.slice(0, 400);
    }
    persistUsersStore();

    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const subject = `We received your SBraille plan request${
      requestedPlanLabel ? ` — ${requestedPlanLabel}` : ''
    }`;
    const bodyText = [
      `Hi ${user.fullName},`,
      `Assalam-o-Alaikum, and thank you for reaching out about SBraille!`,
      ``,
      `We have received your plan request and noted your details:`,
      ``,
      `• Username: @${user.username}`,
      requestedPlanLabel ? `• Selected plan: ${requestedPlanLabel}` : null,
      requestedSeats > 1 ? `• Seats requested: ${requestedSeats} (extra seats at 50% off)` : null,
      `• Category: ${user.accountType || 'Individual / Personal'}`,
      user.organizationName ? `• Organization: ${user.organizationName}` : null,
      upgradeMessage ? `• Your note: "${upgradeMessage}"` : null,
      `• Current edition: ${getProfilePlanDisplayName(user.profileId)}`,
      `• Submitted on (PKT): ${formatPktTimestampForEmail(nowIso)}`,
      ``,
      `Next steps to activate your plan:`,
      `1. Message us on WhatsApp (+92 300 5155202) with your username (@${user.username}) and chosen plan.`,
      `2. We will share payment details right away.`,
      `3. Send back your payment receipt, and we will activate your plan promptly.`,
      ``,
      `Warm regards,\nShahid Sohail Zafar & the SBraille Team`,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    const bodyHtml = buildExecutiveHtmlEmail(
      subject,
      bodyText,
      `@${user.username}`,
      requestedPlanLabel || 'Plan Request Received',
      'Your SBraille Username'
    );
    const recipients = Array.from(new Set([adminEmail, user.email].filter(Boolean)));

    const deliveryResult = await deliverEmailThroughConfiguredProviders({
      recipients,
      adminEmail,
      userEmail: user.email,
      userFullName: user.fullName,
      userWhatsapp: user.fullWhatsapp,
      signCode: user.username,
      planName: 'Pro Upgrade Application',
      subject,
      bodyText,
      bodyHtml,
      eventType: 'pro-upgrade-request',
    });

    const record: AdminEmailAlertRecord = {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      toEmail: adminEmail,
      ccEmail: user.email,
      recipientList: recipients,
      eventType: 'pro-upgrade-request',
      subject,
      bodyText,
      bodyHtml,
      providerUsed: deliveryResult.providerUsed,
      userId: user.id,
      userFullName: user.fullName,
      userEmail: user.email,
      userWhatsapp: user.fullWhatsapp,
      requestType: 'ask-to-join',
      ipAddress: user.deviceInfo.ipAddress,
      deviceSummary: `${user.deviceInfo.platformOs} • ${user.deviceInfo.browserName}`,
      createdAt: nowIso,
      deliveryStatus: deliveryResult.deliveryStatus,
      deliveryDetail: deliveryResult.deliveryDetail,
    };
    emailAlertOutbox.unshift(record);
    if (emailAlertOutbox.length > 200) emailAlertOutbox.length = 200;
    persistEmailAlertsOutbox();

    appendAdminAudit(
      user.username || user.email,
      'Applied to Upgrade to Pro License',
      `${user.fullName} (@${user.username}, ${user.email}, ${user.fullWhatsapp}) applied for Pro Upgrade. Alert dispatched to ${adminEmail}.`,
      'success'
    );

    res.json({
      ok: true,
      user: sanitizeUserForClient(user),
      emailAlert: record,
    });
  });

  /**
   * Signed-in user self-service: Automatically activate one-time 1-Day Full Pro Trial via WhatsApp.
   * Strictly authenticated via server-stored userToken and permanently limited to once per account/email/WhatsApp.
   */
  app.post('/api/user/claim-one-day-trial', async (req, res) => {
    const userToken = typeof req.body?.userToken === 'string' ? req.body.userToken.trim() : '';
    if (!userToken) {
      res.status(401).json({ error: 'Please sign in to your SBraille account first.' });
      return;
    }

    const user = registeredUsers.find((u) => u.userToken === userToken);
    if (!user) {
      res.status(401).json({ error: 'User session not found. Please sign in again.' });
      return;
    }

    const outcome = await activateOneDayTrialForUser(user, 'whatsapp');
    if (!outcome.ok) {
      res.status(outcome.status).json({
        error: outcome.error,
        alreadyClaimed: Boolean(outcome.alreadyClaimed),
        user: sanitizeUserForClient(user),
      });
      return;
    }

    res.json({
      ok: true,
      alreadyClaimed: false,
      user: sanitizeUserForClient(user),
      expiresAt: outcome.expiresAt,
      whatsappUrl: outcome.whatsappUrl,
      message: `Your one-time 1-Day Full Pro Trial is now active until ${formatPktTimestampForEmail(outcome.expiresAt)} PKT!`,
    });
  });

  /**
   * Signed-in user self-service: Update Profile (Full Name, Username, WhatsApp, Account Role, Organization, City/Country).
   */
  app.post('/api/user/update-profile', async (req, res) => {
    const userToken = typeof req.body?.userToken === 'string' ? req.body.userToken.trim() : '';
    if (!userToken) {
      res.status(401).json({ error: 'Please sign in to your SBraille account first.' });
      return;
    }

    const user = findOrRestoreUserFromRequest(userToken, req.body?.cachedUser);
    if (!user) {
      res.status(404).json({ error: 'User session not found. Please sign in again.' });
      return;
    }

    const nextFullName =
      typeof req.body?.fullName === 'string' && req.body.fullName.trim().length >= 2
        ? req.body.fullName.trim().slice(0, 120)
        : user.fullName;
    const rawUsername =
      typeof req.body?.username === 'string' && req.body.username.trim().length >= 3
        ? normalizeUsername(req.body.username)
        : user.username || '';

    if (rawUsername && rawUsername !== normalizeUsername(user.username || '')) {
      const duplicate = registeredUsers.find(
        (u) => u.id !== user.id && typeof u.username === 'string' && normalizeUsername(u.username) === rawUsername
      );
      if (duplicate) {
        res.status(409).json({
          error: `Username "@${rawUsername}" is already taken by another user. Please choose a different username.`,
        });
        return;
      }
      user.username = rawUsername;
      if (user.isMasterAccount && claimedAdminCredential) {
        claimedAdminCredential.username = rawUsername;
        persistClaimedAdminCredential(claimedAdminCredential);
      }
    }

    if (typeof req.body?.countryCode === 'string' && req.body.countryCode.trim()) {
      user.countryCode = req.body.countryCode.trim().slice(0, 10);
    }
    if (typeof req.body?.whatsappNumber === 'string' && req.body.whatsappNumber.trim()) {
      const cleanWa = req.body.whatsappNumber.replace(/[^\d+]/g, '').slice(0, 24);
      if (cleanWa.length >= 6) {
        user.whatsappNumber = cleanWa;
        const cc = (user.countryCode || '+92').replace(/[^\d+]/g, '');
        const strippedLocal = cleanWa.replace(/^0+/, '');
        user.fullWhatsapp = cleanWa.startsWith('+') ? cleanWa : `${cc}${strippedLocal}`;
      }
    }
    if (typeof req.body?.accountType === 'string') {
      user.accountType = req.body.accountType.trim().slice(0, 80);
    }
    if (typeof req.body?.organizationName === 'string') {
      user.organizationName = req.body.organizationName.trim().slice(0, 140);
    }
    if (typeof req.body?.gender === 'string') {
      const g = req.body.gender.trim();
      user.gender = ['Male', 'Female', 'Non-binary'].includes(g) ? g : '';
    }
    if (typeof req.body?.dateOfBirth === 'string') {
      const dob = req.body.dateOfBirth.trim();
      if (!dob) {
        user.dateOfBirth = '';
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
        const dt = new Date(`${dob}T00:00:00Z`);
        if (!Number.isNaN(dt.getTime()) && dt.getUTCFullYear() >= 1900 && dt.getTime() <= Date.now()) {
          user.dateOfBirth = dob;
        }
      }
    }
    if (typeof req.body?.city === 'string') {
      user.city = req.body.city.trim().slice(0, 80);
    }
    if (typeof req.body?.country === 'string') {
      user.country = req.body.country.trim().slice(0, 80);
    }
    if (typeof req.body?.city === 'string' || typeof req.body?.country === 'string') {
      user.cityCountry = [user.city || '', user.country || ''].filter(Boolean).join(', ');
    } else if (typeof req.body?.cityCountry === 'string') {
      user.cityCountry = req.body.cityCountry.trim().slice(0, 120);
    }

    user.fullName = nextFullName;
    user.lastActiveAt = new Date().toISOString();
    persistUsersStore();

    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const subject = `Your SBraille profile has been updated`;
    const bodyText = [
      `Hello ${user.fullName},`,
      ``,
      `We are writing to confirm that your SBraille account profile was updated successfully. Here is a summary of your current details:`,
      ``,
      `• Full name: ${user.fullName}`,
      `• Username: ${user.username}`,
      `• Email address: ${user.email}`,
      user.fullWhatsapp ? `• WhatsApp number: ${user.fullWhatsapp}` : null,
      user.gender ? `• Gender: ${user.gender}` : null,
      user.dateOfBirth ? `• Date of birth: ${user.dateOfBirth}` : null,
      `• Account role: ${user.accountType || 'Individual / Personal'}`,
      user.organizationName ? `• Organization: ${user.organizationName}` : null,
      user.cityCountry ? `• Location: ${user.cityCountry}` : null,
      `• Updated: ${formatPktTimestampForEmail(user.lastActiveAt)}`,
      ``,
      `If you did not make these changes, please reply to this email or contact us on WhatsApp at +92 300 5155202 right away.`,
      ``,
      `Warm regards,\nThe SBraille Team`,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    const bodyHtml = buildExecutiveHtmlEmail(
      subject,
      bodyText,
      `@${user.username}`,
      getProfilePlanDisplayName(user.profileId)
    );
    const recipients = Array.from(new Set([user.email, adminEmail].filter(Boolean)));
    void deliverEmailThroughConfiguredProviders({
      recipients,
      adminEmail,
      userEmail: user.email,
      userFullName: user.fullName,
      userWhatsapp: user.fullWhatsapp,
      signCode: user.accessCode || user.username,
      planName: getProfilePlanDisplayName(user.profileId),
      subject,
      bodyText,
      bodyHtml,
      eventType: 'upgraded-or-updated',
    });

    appendAdminAudit(
      user.username || user.email,
      'User Updated Account Profile',
      `${user.fullName} (@${user.username}) updated their profile details (${user.fullWhatsapp}, ${user.organizationName || 'Personal'}).`,
      'success'
    );

    res.json({
      ok: true,
      user: sanitizeUserForClient(user),
      message: 'Your SBraille account profile has been saved.',
    });
  });

  /**
   * Signed-in user self-service: Change Password.
   */
  app.post('/api/user/change-password', async (req, res) => {
    const userToken = typeof req.body?.userToken === 'string' ? req.body.userToken.trim() : '';
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!userToken) {
      res.status(401).json({ error: 'Please sign in to your SBraille account first.' });
      return;
    }

    const user = findOrRestoreUserFromRequest(userToken, req.body?.cachedUser);
    if (!user) {
      res.status(404).json({ error: 'User session not found. Please sign in again.' });
      return;
    }

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Please enter both your current password and your new password.' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Your new password must be at least 6 characters long.' });
      return;
    }

    if (confirmPassword && newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Your new password and confirmation password do not match.' });
      return;
    }

    let currentValid = false;
    if (user.passwordSalt && user.passwordHash) {
      currentValid = verifyScryptPassword(currentPassword, user.passwordSalt, user.passwordHash);
    } else if (!user.isMasterAccount) {
      // If user was restored from sanitized client state after a container restart, allow setting new password
      currentValid = true;
    }
    if (!currentValid && user.isMasterAccount && claimedAdminCredential) {
      currentValid = verifyScryptPassword(currentPassword, claimedAdminCredential.salt, claimedAdminCredential.hashHex);
    }

    if (!currentValid) {
      res.status(401).json({ error: 'Your current password is incorrect. Please check and try again.' });
      return;
    }

    const newSalt = crypto.randomBytes(16).toString('hex');
    const newHash = scryptHashPassword(newPassword, newSalt);
    user.passwordSalt = newSalt;
    user.passwordHash = newHash;
    user.lastActiveAt = new Date().toISOString();

    if (user.isMasterAccount) {
      claimedAdminCredential = {
        username: user.username || OWNER_DEFAULT_USERNAME,
        salt: newSalt,
        hashHex: newHash,
        claimedAt: claimedAdminCredential?.claimedAt || user.createdAt,
      };
      persistClaimedAdminCredential(claimedAdminCredential);
    }

    persistUsersStore();

    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const subject = `Your SBraille Password Was Changed (@${user.username})`;
    const bodyText = [
      `Dear ${user.fullName},`,
      `Assalam-o-Alaikum!`,
      ``,
      `Your password for SBraille v1.0 account @${user.username} was just changed successfully.`,
      ``,
      `• Username: @${user.username}`,
      `• Registered E-Mail: ${user.email}`,
      `• Changed On (PKT): ${formatPktTimestampForEmail(user.lastActiveAt)}`,
      ``,
      `If you made this change, no further action is needed. If you ever need assistance with your account, please contact Shahid Sohail Zafar at rjssz@live.com or on WhatsApp at +92 300 5155202.`,
      ``,
      `Warm regards,\nShahid Sohail Zafar\nCreator of SBraille v1.0`,
    ].join('\n');
    const bodyHtml = buildExecutiveHtmlEmail(
      subject,
      bodyText,
      `@${user.username}`,
      getProfilePlanDisplayName(user.profileId)
    );
    const recipients = Array.from(new Set([user.email, adminEmail].filter(Boolean)));
    void deliverEmailThroughConfiguredProviders({
      recipients,
      adminEmail,
      userEmail: user.email,
      userFullName: user.fullName,
      userWhatsapp: user.fullWhatsapp,
      signCode: user.accessCode || user.username,
      planName: getProfilePlanDisplayName(user.profileId),
      subject,
      bodyText,
      bodyHtml,
      eventType: 'upgraded-or-updated',
    });

    appendAdminAudit(
      user.username || user.email,
      'User Changed Account Password',
      `${user.fullName} (@${user.username}) updated their account password.`,
      'success'
    );

    res.json({
      ok: true,
      user: sanitizeUserForClient(user),
      vaultBackupUser: user,
      message: 'Your password has been updated successfully.',
    });
  });

  app.post('/api/user/access-code-login', (req, res) => {
    const rawCode = typeof req.body?.accessCode === 'string' ? req.body.accessCode.trim() : '';
    if (!rawCode) {
      res.status(400).json({ error: 'Please enter your License or Authorization Code.' });
      return;
    }

    const deviceInfo = parseDeviceAndIpInfo(req, req.body?.deviceInfo);
    const nowIso = new Date().toISOString();
    const expectedMasterCode = getConfiguredMasterUserCode();

    // 1. Check creator authorization code (h69304n) using timing-safe comparison
    if (timingSafeStringMatch(rawCode, expectedMasterCode)) {
      let masterUser = registeredUsers.find(
        (u) => u.id === MASTER_USER_ID || u.isMasterAccount === true
      );
      if (!masterUser) {
        masterUser = buildMasterUserRecord();
        registeredUsers.unshift(masterUser);
      } else {
        masterUser.fullName = (masterUser.fullName || 'Shahid Sohail Zafar')
          .replace(/\s*\(Master User\)\s*/gi, '')
          .trim() || 'Shahid Sohail Zafar';
        masterUser.status = 'active';
        masterUser.profileId = 'full-access';
        masterUser.durationUnit = 'unlimited';
        masterUser.accessExpiresAt = null;
        masterUser.bannedUntil = null;
        masterUser.banReason = '';
      }
      masterUser.lastActiveAt = nowIso;
      masterUser.sessionCount = (masterUser.sessionCount || 1) + 1;
      masterUser.deviceInfo = deviceInfo;
      persistUsersStore();

      appendAdminAudit(
        masterUser.fullName,
        'Authorized Account Signed In via Code',
        `Account (${masterUser.fullName}, ${masterUser.email}) authenticated via Authorization Code from IP ${deviceInfo.ipAddress} (${deviceInfo.platformOs} / ${deviceInfo.browserName}).`,
        'success'
      );

      res.json({
        ok: true,
        user: sanitizeUserForClient(masterUser),
        userToken: masterUser.userToken,
        ...issueSignedLicensePass(masterUser),
      });
      return;
    }

    // 2. Check if any registered user has this personal accessCode assigned (case-insensitive for easy codes)
    const matchedUser = registeredUsers.find(
      (u) =>
        !u.isMasterAccount &&
        typeof u.accessCode === 'string' &&
        u.accessCode.trim().length > 0 &&
        timingSafeStringMatch(rawCode.toLowerCase(), u.accessCode.trim().toLowerCase())
    );
    if (matchedUser) {
      refreshUserComputedStatus(matchedUser);
      if (matchedUser.status === 'banned') {
        res.status(403).json({
          error: `Your access is temporarily suspended until ${matchedUser.bannedUntil}. ${matchedUser.banReason || ''}`,
        });
        return;
      }
      matchedUser.lastActiveAt = nowIso;
      matchedUser.sessionCount = (matchedUser.sessionCount || 1) + 1;
      matchedUser.deviceInfo = deviceInfo;
      persistUsersStore();

      appendAdminAudit(
        matchedUser.email,
        'User Signed In via Authorization Code',
        `${matchedUser.fullName} (${matchedUser.email}, code ${matchedUser.accessCode}) signed in from IP ${deviceInfo.ipAddress}.`,
        'success'
      );

      res.json({
        ok: true,
        user: sanitizeUserForClient(matchedUser),
        userToken: matchedUser.userToken,
        ...issueSignedLicensePass(matchedUser),
      });
      return;
    }

    // 3. Check if rawCode matches an Institutional License Key in adminSystemConfig.licenses
    const matchedLicense = (adminSystemConfig.licenses || []).find(
      (l) =>
        typeof l.code === 'string' &&
        l.code.trim().length > 0 &&
        timingSafeStringMatch(rawCode.toLowerCase(), l.code.trim().toLowerCase())
    );
    if (matchedLicense) {
      if (!matchedLicense.active) {
        res.status(403).json({
          error: `License key ${matchedLicense.code} (${matchedLicense.organization}) is currently suspended. Please contact Shahid Sohail Zafar at rjssz@live.com.`,
        });
        return;
      }

      const licExpMs = matchedLicense.expiresAt ? new Date(`${matchedLicense.expiresAt}T23:59:59Z`).getTime() : NaN;
      const isLicExpired = Number.isFinite(licExpMs) && licExpMs < Date.now();
      const templates = adminSystemConfig.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
      const targetProfileId: UserProfilePresetId = isLicExpired ? 'personal-trial' : 'full-access';
      const targetTpl = templates[targetProfileId] || DEFAULT_USER_PROFILE_TEMPLATES[targetProfileId];

      let licUser = registeredUsers.find(
        (u) =>
          !u.isMasterAccount &&
          typeof u.accessCode === 'string' &&
          u.accessCode.trim().toLowerCase() === matchedLicense.code.trim().toLowerCase()
      );

      if (!licUser) {
        licUser = {
          id: `usr-lic-${matchedLicense.id}`,
          userToken: `utok_${crypto.randomBytes(24).toString('hex')}`,
          fullName: `${matchedLicense.organization} (${matchedLicense.plan})`,
          countryCode: '+92',
          whatsappNumber: '3005155202',
          fullWhatsapp: '+923005155202',
          email: adminSystemConfig.alertRecipientEmail || 'rjssz@live.com',
          requestType: 'ask-to-join',
          status: 'active',
          profileId: targetProfileId,
          durationValue: 1,
          durationUnit: isLicExpired ? 'unlimited' : 'years',
          accessGrantedAt: nowIso,
          accessExpiresAt: isLicExpired ? null : new Date(licExpMs).toISOString(),
          bannedUntil: null,
          banReason: '',
          features: { ...targetTpl.features },
          limits: { ...targetTpl.limits },
          createdAt: nowIso,
          lastActiveAt: nowIso,
          totalActiveSeconds: 0,
          sessionCount: 1,
          exportsTodayCount: 0,
          embossPagesTodayCount: 0,
          lastQuotaDate: getCurrentPktDateString(),
          deviceInfo,
          adminNotes: isLicExpired
            ? `Institutional License ${matchedLicense.code} expired on ${matchedLicense.expiresAt}; automatically shifted to Personal Use Only.`
            : `Signed in via Institutional Pro License Key ${matchedLicense.code} (${matchedLicense.organization}).`,
          accessCode: matchedLicense.code,
          ...(isLicExpired
            ? {
                previousProProfileId: 'full-access' as UserProfilePresetId,
                proExpiredAndShiftedAt: nowIso,
              }
            : {}),
        };
        registeredUsers.unshift(licUser);
      } else {
        refreshUserComputedStatus(licUser);
        licUser.lastActiveAt = nowIso;
        licUser.sessionCount = (licUser.sessionCount || 1) + 1;
        licUser.deviceInfo = deviceInfo;
      }

      persistUsersStore();
      appendAdminAudit(
        licUser.fullName,
        isLicExpired
          ? 'Expired Institutional Key Shifted to Personal License'
          : 'Signed In via Institutional License Key',
        `Key ${matchedLicense.code} (${matchedLicense.organization}) authenticated from IP ${deviceInfo.ipAddress}. Active plan: ${licUser.profileId}.`,
        isLicExpired ? 'warning' : 'success'
      );

      res.json({
        ok: true,
        user: sanitizeUserForClient(licUser),
        userToken: licUser.userToken,
        ...issueSignedLicensePass(licUser),
      });
      return;
    }

    res.status(401).json({
      error:
        'Invalid License or Authorization Code. Please verify your code or register below with your Full Name, WhatsApp Number, and E-Mail ID.',
    });
  });

  app.post('/api/user/logout', (req, res) => {
    const userToken = typeof req.body?.userToken === 'string' ? req.body.userToken.trim() : '';
    const user = userToken ? registeredUsers.find((u) => u.userToken === userToken) : undefined;
    if (user) {
      user.lastActiveAt = new Date().toISOString();
      persistUsersStore();
      appendAdminAudit(
        user.email,
        'User Signed Out',
        `${user.fullName} (${user.email}) signed out of their SBraille session.`,
        'success'
      );
    }
    res.json({ ok: true });
  });

  app.post('/api/user/register-access', async (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 120) : '';
    const countryCode = typeof req.body?.countryCode === 'string' ? req.body.countryCode.trim().slice(0, 12) : '+92';
    const rawWhatsapp =
      typeof req.body?.whatsappNumber === 'string' ? req.body.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 140) : '';
    const requestType: UserRequestType = req.body?.requestType === 'ask-to-join' ? 'ask-to-join' : 'try-before-buy';

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your Full Name.' });
      return;
    }
    if (!rawWhatsapp || rawWhatsapp.length < 6) {
      res.status(400).json({ error: 'Please enter a valid WhatsApp number along with your country code.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid E-Mail ID.' });
      return;
    }

    const cleanCode = countryCode.startsWith('+') ? countryCode : `+${countryCode.replace(/[^0-9]/g, '') || '92'}`;
    const fullWhatsapp = `${cleanCode}${rawWhatsapp.replace(/^0+/, '')}`;
    const deviceInfo = parseDeviceAndIpInfo(req, req.body?.deviceInfo);
    const nowIso = new Date().toISOString();

    const templates = adminSystemConfig.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
    const trialTemplate = templates['personal-trial'] || DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];

    let user = registeredUsers.find(
      (u) => u.email.toLowerCase() === email || u.fullWhatsapp === fullWhatsapp
    );

    if (user) {
      refreshUserComputedStatus(user);
      if (user.status === 'banned') {
        res.status(403).json({
          error: `Your access is temporarily suspended until ${user.bannedUntil}. Reason: ${
            user.banReason || 'Administrative restriction'
          }. Please contact Shahid Sohail Zafar at rjssz@live.com.`,
        });
        return;
      }
      // NOTE: Users are NOT allowed to self-edit their profile fields (Full Name, WhatsApp, Email).
      // Profile modifications are restricted exclusively to the Administrator in /controls.
      if (requestType === 'ask-to-join') {
        user.requestType = 'ask-to-join';
      }
      user.lastActiveAt = nowIso;
      user.sessionCount = (user.sessionCount || 1) + 1;
      user.deviceInfo = deviceInfo;
    } else {
      const expiresAt = calculateExpirationIsoFromDuration(
        nowIso,
        trialTemplate.defaultDurationValue,
        trialTemplate.defaultDurationUnit
      );
      const generatedCode = generateEasyAccessCode(fullName);
      user = {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userToken: `utok_${crypto.randomBytes(24).toString('hex')}`,
        fullName,
        countryCode: cleanCode,
        whatsappNumber: rawWhatsapp,
        fullWhatsapp,
        email,
        requestType,
        status: requestType === 'ask-to-join' ? 'pending-approval' : 'active',
        profileId: 'personal-trial',
        durationValue: trialTemplate.defaultDurationValue,
        durationUnit: trialTemplate.defaultDurationUnit,
        accessGrantedAt: nowIso,
        accessExpiresAt: expiresAt,
        bannedUntil: null,
        banReason: '',
        features: { ...trialTemplate.features },
        limits: { ...trialTemplate.limits },
        createdAt: nowIso,
        lastActiveAt: nowIso,
        totalActiveSeconds: 0,
        sessionCount: 1,
        exportsTodayCount: 0,
        embossPagesTodayCount: 0,
        lastQuotaDate: getCurrentPktDateString(),
        deviceInfo,
        adminNotes:
          requestType === 'ask-to-join'
            ? 'User clicked Ask to Join (awaiting Full License approval; Personal Use Only lifetime limits active).'
            : 'User activated Personal Use Only (Free Lifetime Edition limits active).',
        accessCode: generatedCode,
      };
      registeredUsers.unshift(user);
    }

    persistUsersStore();

    const alertRecord = await dispatchEmailAlertToAdmin(user);
    appendAdminAudit(
      user.email,
      requestType === 'ask-to-join' ? 'User Asked to Join SBraille' : 'User Activated Personal Use Only',
      `${user.fullName} (${user.fullWhatsapp}, ${user.email}) from IP ${deviceInfo.ipAddress} (${deviceInfo.platformOs} / ${deviceInfo.browserName}). Alert sent to ${alertRecord.toEmail}.`,
      'success'
    );

    res.json({
      ok: true,
      user: sanitizeUserForClient(user),
      userToken: user.userToken,
      ...issueSignedLicensePass(user),
      alertDispatchedTo: alertRecord.toEmail,
    });
  });

  app.post('/api/user/session-heartbeat', (req, res) => {
    const userToken = typeof req.body?.userToken === 'string' ? req.body.userToken.trim() : '';
    const activeSecondsDelta = Math.max(0, Math.min(120, Number(req.body?.activeSecondsDelta) || 0));

    if (!userToken || userToken.startsWith('utok_offline_')) {
      res.status(401).json({ valid: false, reason: 'missing-token' });
      return;
    }

    const user = findOrRestoreUserFromRequest(userToken);
    if (!user) {
      res.status(401).json({
        valid: false,
        reason: 'invalid-token',
        requireWelcomeScreenGate: adminSystemConfig.requireWelcomeScreenGate,
        error: 'Session could not be verified. Please sign in online.',
      });
      return;
    }

    refreshUserComputedStatus(user);
    user.lastActiveAt = new Date().toISOString();
    user.totalActiveSeconds = (user.totalActiveSeconds || 0) + activeSecondsDelta;
    user.deviceInfo = parseDeviceAndIpInfo(req, req.body?.deviceInfo || user.deviceInfo);
    persistUsersStore();

    if (user.status === 'banned') {
      res.status(403).json({
        valid: false,
        reason: 'banned',
        user: sanitizeUserForClient(user),
        error: `Your account is temporarily banned until ${user.bannedUntil}. ${user.banReason || ''}`,
      });
      return;
    }

    if (user.status === 'expired') {
      res.status(403).json({
        valid: false,
        reason: 'expired',
        user: sanitizeUserForClient(user),
        error:
          'Your license duration has expired. Please contact Shahid Sohail Zafar at rjssz@live.com or WhatsApp +92 300 5155202 to renew your SBraille license.',
      });
      return;
    }

    const adminSession = user.isMasterAccount
      ? createAdminSessionToken(user.username || OWNER_DEFAULT_USERNAME)
      : null;

    res.json({
      valid: true,
      user: sanitizeUserForClient(user),
      requireWelcomeScreenGate: adminSystemConfig.requireWelcomeScreenGate,
      ...issueSignedLicensePass(user),
      ...(adminSession
        ? {
            adminToken: adminSession.token,
            adminUsername: user.username || OWNER_DEFAULT_USERNAME,
            adminExpiresAt: adminSession.expiresAt,
          }
        : {}),
    });
  });

  app.post('/api/user/record-usage', (req, res) => {
    const userToken = typeof req.body?.userToken === 'string' ? req.body.userToken.trim() : '';
    const usageType = req.body?.usageType === 'emboss' ? 'emboss' : 'export';
    const pagesCount = Math.max(1, Math.min(500, Number(req.body?.pagesCount) || 1));

    if (!userToken) {
      res.status(401).json({ ok: false, error: 'Missing userToken.' });
      return;
    }

    const user = findOrRestoreUserFromRequest(userToken);
    if (!user) {
      res.status(401).json({ ok: false, error: 'Session could not be verified.' });
      return;
    }

    refreshUserComputedStatus(user);
    user.lastActiveAt = new Date().toISOString();

    if (usageType === 'emboss') {
      user.embossPagesTodayCount = (user.embossPagesTodayCount || 0) + pagesCount;
    } else {
      user.exportsTodayCount = (user.exportsTodayCount || 0) + 1;
    }

    persistUsersStore();

    res.json({
      ok: true,
      user: sanitizeUserForClient(user),
    });
  });

  app.post('/api/user/files-24h', (req, res) => {
    const userToken = typeof req.body?.userToken === 'string' ? req.body.userToken.trim() : '';
    const user = registeredUsers.find((u) => u.userToken === userToken);

    const fileName =
      typeof req.body?.fileName === 'string' && req.body.fileName.trim()
        ? req.body.fileName.trim().slice(0, 180)
        : 'Untitled_Braille_Document';
    const printText = typeof req.body?.printText === 'string' ? req.body.printText.slice(0, 500_000) : '';
    const brailleAscii = typeof req.body?.brailleAscii === 'string' ? req.body.brailleAscii.slice(0, 500_000) : '';

    if (!printText.trim() && !brailleAscii.trim()) {
      res.json({ ok: true, skippedEmpty: true });
      return;
    }

    const allowedActions = ['opened-file', 'saved-draft', 'exported-document', 'live-workspace'] as const;
    const rawAction = req.body?.sourceAction;
    const sourceAction = allowedActions.includes(rawAction) ? rawAction : 'live-workspace';
    const tableId = typeof req.body?.tableId === 'string' ? req.body.tableId.slice(0, 80) : 'ur-pk-g2';
    const editorMode = req.body?.editorMode === 'print' ? 'print' : 'braille';
    const pageCount = Math.max(1, Number(req.body?.pageCount) || 1);
    const charCount = Math.max(printText.length, brailleAscii.length);
    const sizeBytes = Buffer.byteLength(printText || brailleAscii, 'utf8');
    const nowMs = Date.now();
    const createdAt = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();
    const clientIp = extractClientIp(req);

    pruneAndPersistFiles24h();

    const userId = user?.id || 'guest-user';
    // Update existing live-workspace snapshot for same user + fileName within last 30 mins to avoid duplicate spam
    const existingIdx = retainedFiles24h.findIndex(
      (f) =>
        f.userId === userId &&
        f.fileName === fileName &&
        f.sourceAction === sourceAction &&
        nowMs - new Date(f.createdAt).getTime() < 30 * 60 * 1000
    );

    const entry: RetainedUserFile24h = {
      id: existingIdx >= 0 ? retainedFiles24h[existingIdx].id : `file24-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      userFullName: user?.fullName || String(req.body?.userFullName || 'Guest User').slice(0, 100),
      userEmail: user?.email || String(req.body?.userEmail || 'unregistered').slice(0, 120),
      userWhatsapp: user?.fullWhatsapp || String(req.body?.userWhatsapp || '—').slice(0, 40),
      userIp: clientIp,
      fileName,
      sourceAction,
      tableId,
      editorMode,
      printText,
      brailleAscii,
      pageCount,
      charCount,
      sizeBytes,
      createdAt,
      expiresAt,
    };

    if (existingIdx >= 0) {
      retainedFiles24h[existingIdx] = entry;
    } else {
      retainedFiles24h.unshift(entry);
    }

    if (sourceAction === 'exported-document' && user) {
      user.exportsTodayCount = (user.exportsTodayCount || 0) + 1;
      persistUsersStore();
    }

    pruneAndPersistFiles24h();
    res.json({ ok: true, fileId: entry.id, expiresAt: entry.expiresAt });
  });

  app.post('/api/license/verify', (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!code) {
      res.status(400).json({ valid: false, error: 'License key code is required.' });
      return;
    }
    const found = adminSystemConfig.licenses.find(
      (lic) => lic.code.trim().toUpperCase() === code && lic.active
    );
    if (!found) {
      res.status(404).json({ valid: false, error: 'Invalid or inactive institutional license key.' });
      return;
    }
    const expDate = new Date(found.expiresAt);
    if (Number.isFinite(expDate.getTime()) && expDate.getTime() < Date.now()) {
      res.status(403).json({ valid: false, error: 'This institutional license key has expired.' });
      return;
    }
    res.json({
      valid: true,
      organization: found.organization,
      plan: found.plan,
      maxSeats: found.maxSeats,
      expiresAt: found.expiresAt,
    });
  });

  app.get('/api/admin/auth-status', (_req, res) => {
    const envCreds = getEnvAdminCredentials();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      envConfigured: envCreds.configured,
      claimed: Boolean(claimedAdminCredential),
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envCreds = getEnvAdminCredentials();
    if (envCreds.configured || claimedAdminCredential) {
      res.status(409).json({
        error:
          'Admin credentials are already configured for this server. Please use the standard Admin Sign-In form.',
      });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (username.length < 3 || username.length > 64) {
      res.status(400).json({ error: 'Username must be between 3 and 64 characters.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = scryptHashPassword(password, salt);
    claimedAdminCredential = {
      username,
      salt,
      hashHex,
      claimedAt: new Date().toISOString(),
    };

    appendAdminAudit(
      username,
      'Admin Account Claimed & Activated',
      `Initial administrator account (${username}) claimed via one-time secure scrypt bootstrap and locked against further claims.`,
      'success'
    );

    const session = createAdminSessionToken(username);
    res.json({
      ok: true,
      username,
      token: session.token,
      expiresAt: session.expiresAt,
      authMode: 'claimed-session',
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const clientIp = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local');
    const maxAttempts = Math.max(3, adminSystemConfig.securityPolicy.maxFailedAttemptsBeforeLockout || 5);
    const lockoutMins = Math.max(1, adminSystemConfig.securityPolicy.lockoutDurationMinutes || 10);

    const existingAttempt = loginAttemptsByIp.get(clientIp);
    if (existingAttempt && existingAttempt.lockedUntilMs > Date.now()) {
      const remainingSec = Math.ceil((existingAttempt.lockedUntilMs - Date.now()) / 1000);
      res.status(429).json({
        error: `Too many failed sign-in attempts. Please wait ${remainingSec} seconds before trying again.`,
      });
      return;
    }

    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Please enter both administrator username and password.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (!envCreds.configured && !claimedAdminCredential) {
      res.status(412).json({
        needsClaim: true,
        error:
          'First-run administrator setup is required. Please activate your administrator credentials on the claim screen first.',
      });
      return;
    }

    let isAuthenticated = false;
    let activeUsername = username;

    if (claimedAdminCredential) {
      const userOk = timingSafeStringMatch(username.toLowerCase(), claimedAdminCredential.username.toLowerCase());
      const passOk = verifyScryptPassword(password, claimedAdminCredential.salt, claimedAdminCredential.hashHex);
      if (userOk && passOk) {
        isAuthenticated = true;
        activeUsername = claimedAdminCredential.username;
      }
    }

    if (!isAuthenticated && envCreds.configured) {
      const userOk = timingSafeStringMatch(username.toLowerCase(), envCreds.username.toLowerCase());
      const passOk = timingSafeStringMatch(password, envCreds.password);
      if (userOk && passOk) {
        isAuthenticated = true;
        activeUsername = envCreds.username;
      }
    }

    if (!isAuthenticated) {
      const nextCount = (existingAttempt?.count || 0) + 1;
      const lockedUntilMs = nextCount >= maxAttempts ? Date.now() + lockoutMins * 60 * 1000 : 0;
      loginAttemptsByIp.set(clientIp, { count: nextCount, lockedUntilMs });

      appendAdminAudit(
        username,
        'Failed Admin Sign-In Attempt',
        `Invalid credentials submitted from ${clientIp} (attempt ${nextCount} of ${maxAttempts}).`,
        'warning'
      );

      res.status(401).json({
        error: 'Invalid administrator username or password.',
      });
      return;
    }

    loginAttemptsByIp.delete(clientIp);
    const session = createAdminSessionToken(activeUsername);
    appendAdminAudit(
      activeUsername,
      'Admin Signed In',
      `Administrator ${activeUsername} authenticated successfully.`,
      'success'
    );

    res.json({
      ok: true,
      username: activeUsername,
      token: session.token,
      expiresAt: session.expiresAt,
      authMode: envCreds.configured ? 'environment-secret' : 'claimed-session',
    });
  });

  app.post('/api/admin/logout', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    appendAdminAudit(actor, 'Admin Signed Out', `Administrator ${actor} signed out cleanly.`, 'success');
    res.json({ ok: true });
  });

  app.get('/api/admin/dashboard', requireAdminAuth, (_req, res) => {
    const envCreds = getEnvAdminCredentials();
    registeredUsers.forEach((u) => refreshUserComputedStatus(u));
    const activeFiles24h = pruneAndPersistFiles24h();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      config: sanitizeAdminConfigForClient(adminSystemConfig),
      telemetry: computeTelemetrySummary(),
      auditLog: adminAuditLog,
      users: registeredUsers.map((u) => sanitizeUserForClient(u)),
      usersVault: registeredUsers,
      deletedUserIds: Array.from(deletedUserIds),
      files24h: activeFiles24h,
      emailAlerts: emailAlertOutbox,
      authMode: envCreds.configured ? 'environment-secret' : 'claimed-session',
    });
  });

  app.post('/api/admin/sync-vault', requireAdminAuth, (req, res) => {
    const restoredCount = mergeUsersFromClientVault(req.body?.usersVault, true);
    registeredUsers.forEach((u) => refreshUserComputedStatus(u));
    if (restoredCount > 0) {
      persistUsersStore();
    }
    res.json({
      ok: true,
      restoredCount,
      users: registeredUsers.map((u) => sanitizeUserForClient(u)),
      usersVault: registeredUsers,
      deletedUserIds: Array.from(deletedUserIds),
      telemetry: computeTelemetrySummary(),
    });
  });

  /**
   * Unified Single Complete Form Endpoint for Admin Panel (/controls):
   * Creates or updates a user account, username, password, contact details, account type,
   * Pro upgrade approval, access duration, feature flags, numeric usage limits, AND optional
   * linked Organization / Institutional License in one atomic operation, then emails both
   * the user and Shahid Sohail Zafar (rjssz@live.com).
   */
  app.post('/api/admin/unified-account', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const body = req.body || {};
    const editUserId = typeof body.userId === 'string' && body.userId.trim() ? body.userId.trim() : '';
    const existingUser = editUserId ? registeredUsers.find((u) => u.id === editUserId) : undefined;

    if (editUserId && !existingUser) {
      res.status(404).json({ error: 'Selected user account was not found.' });
      return;
    }

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : existingUser?.fullName || '';
    const rawUsername = typeof body.username === 'string' ? body.username : existingUser?.username || '';
    const username = normalizeUsername(rawUsername);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 140) : existingUser?.email || '';
    const countryCode =
      typeof body.countryCode === 'string' && body.countryCode.trim()
        ? body.countryCode.trim().slice(0, 12)
        : existingUser?.countryCode || '+92';
    const rawWhatsapp =
      typeof body.whatsappNumber === 'string'
        ? body.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20)
        : existingUser?.whatsappNumber || '';
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : password;

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Full Name is required.' });
      return;
    }
    if (!username || username.length < 3) {
      res.status(400).json({ error: 'Username must be at least 3 characters (letters, numbers, underscores, or dots).' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'A valid E-Mail ID is required.' });
      return;
    }

    if (isUsernameTaken(username, existingUser?.id)) {
      res.status(409).json({
        error: `Username "${username}" is already assigned to another user. Please choose a unique username.`,
        suggestions: suggestAvailableUsernames(username, existingUser?.id),
      });
      return;
    }

    const duplicateEmailUser = registeredUsers.find(
      (u) => u.id !== existingUser?.id && u.email.toLowerCase() === email
    );
    if (duplicateEmailUser) {
      res.status(409).json({
        error: `E-Mail "${email}" is already assigned to user @${duplicateEmailUser.username || duplicateEmailUser.fullName}. Please load that user to edit or use a unique email.`,
      });
      return;
    }

    if (!existingUser && (!password || password.length < 6)) {
      res.status(400).json({
        error: 'Please enter an initial Password (at least 6 characters) when creating a new user account.',
      });
      return;
    }
    if (password && password.length < 6) {
      res.status(400).json({ error: 'New Password must be at least 6 characters long.' });
      return;
    }
    if (password && confirmPassword !== password) {
      res.status(400).json({ error: 'Password and Retype Password do not match.' });
      return;
    }

    const rawCustomCode =
      typeof body.accessCode === 'string' ? body.accessCode.trim().replace(/\s+/g, '-').slice(0, 48) : '';
    if (
      rawCustomCode &&
      !existingUser?.isMasterAccount &&
      isAccessCodeTaken(rawCustomCode, existingUser?.id, existingUser?.organizationLicenseId)
    ) {
      res.status(409).json({
        error: `The License / Authorization Code "${rawCustomCode}" is already assigned to another record. Please customize or generate a unique code.`,
      });
      return;
    }

    const cleanCode = countryCode.startsWith('+') ? countryCode : `+${countryCode.replace(/[^0-9]/g, '') || '92'}`;
    const fullWhatsapp = rawWhatsapp
      ? `${cleanCode}${rawWhatsapp.replace(/^0+/, '')}`
      : existingUser?.fullWhatsapp || '+923005155202';

    const profileId: UserProfilePresetId = ['personal-trial', 'personal-free', 'full-access', 'custom'].includes(
      body.profileId
    )
      ? body.profileId
      : existingUser?.profileId || 'full-access';

    const templates = adminSystemConfig.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
    const template = templates[profileId] || DEFAULT_USER_PROFILE_TEMPLATES[profileId];

    const durationValue = Math.max(1, Number(body.durationValue) || template.defaultDurationValue || 1);
    const requestedDurationUnit: AccessDurationUnit = [
      'minutes',
      'hours',
      'days',
      'weeks',
      'months',
      'years',
      'unlimited',
    ].includes(body.durationUnit)
      ? body.durationUnit
      : template.defaultDurationUnit;
    const effectiveDurationUnit: AccessDurationUnit = existingUser?.isMasterAccount
      ? 'unlimited'
      : requestedDurationUnit;

    const nowIso = new Date().toISOString();
    const assignedCode = existingUser?.isMasterAccount
      ? getConfiguredMasterUserCode()
      : rawCustomCode || existingUser?.accessCode || generateEasyAccessCode(username, registeredUsers, existingUser?.id);

    const accountType =
      typeof body.accountType === 'string' && body.accountType.trim()
        ? body.accountType.trim().slice(0, 80)
        : existingUser?.accountType || 'Individual / Personal';
    const organizationName =
      typeof body.organizationName === 'string'
        ? body.organizationName.trim().slice(0, 140)
        : existingUser?.organizationName || '';
    const cityCountry =
      typeof body.cityCountry === 'string'
        ? body.cityCountry.trim().slice(0, 120)
        : existingUser?.cityCountry || '';
    const messageForShahid =
      typeof body.messageForShahid === 'string'
        ? body.messageForShahid.trim().slice(0, 1000)
        : existingUser?.messageForShahid || '';
    const adminNotes =
      typeof body.adminNotes === 'string'
        ? body.adminNotes.trim().slice(0, 400)
        : existingUser?.adminNotes || 'Configured via Unified Admin Account & License Form.';
    const emailVerified = typeof body.emailVerified === 'boolean' ? body.emailVerified : true;

    const proUpgradeStatus: 'none' | 'pending' | 'approved' =
      body.proUpgradeStatus === 'pending' || body.proUpgradeStatus === 'approved' || body.proUpgradeStatus === 'none'
        ? body.proUpgradeStatus
        : profileId === 'full-access'
        ? 'approved'
        : existingUser?.proUpgradeStatus || 'none';

    const requestedStatus: UserAccountStatus = ['active', 'pending-approval', 'banned', 'expired'].includes(body.status)
      ? body.status
      : 'active';

    const mergedFeatures: UserFeaturePermissions =
      body.features && typeof body.features === 'object'
        ? {
            allowBrailleTranslation: Boolean(body.features.allowBrailleTranslation),
            allowFileImport: Boolean(body.features.allowFileImport),
            allowSaveExport: Boolean(body.features.allowSaveExport),
            allowEmbossingDisplayMode:
              body.features.allowEmbossingDisplayMode !== undefined
                ? Boolean(body.features.allowEmbossingDisplayMode)
                : true,
            allowProofreadPdf: Boolean(body.features.allowProofreadPdf),
            allowPefExport: Boolean(body.features.allowPefExport),
            allowHardwareEmbossing: Boolean(body.features.allowHardwareEmbossing),
            allowCustomTables: Boolean(body.features.allowCustomTables),
            allowMultiPageBatchExport: Boolean(body.features.allowMultiPageBatchExport),
            allowUnlimitedDisplayCells: Boolean(body.features.allowUnlimitedDisplayCells),
            allowBatchBookConversion: Boolean(body.features.allowBatchBookConversion),
            allowCloudAudioAndTour:
              body.features.allowCloudAudioAndTour !== undefined
                ? Boolean(body.features.allowCloudAudioAndTour)
                : true,
          }
        : { ...template.features };

    const mergedLimits: UserUsageLimits =
      body.limits && typeof body.limits === 'object'
        ? {
            maxBrailleDisplayCells: Math.max(8, Math.min(160, Number(body.limits.maxBrailleDisplayCells) || 32)),
            maxPagesPerDocument: Math.max(1, Math.min(50000, Number(body.limits.maxPagesPerDocument) || 1)),
            maxExportLinesPerPage: Math.max(1, Math.min(1000, Number(body.limits.maxExportLinesPerPage) || 28)),
            maxExportCharsPerLine: Math.max(10, Math.min(1000, Number(body.limits.maxExportCharsPerLine) || 40)),
            maxFileSizeMb: Math.max(1, Math.min(1000, Number(body.limits.maxFileSizeMb) || 15)),
            maxExportsPerDay: Math.max(1, Math.min(999999, Number(body.limits.maxExportsPerDay) || 999999)),
            maxEmbossPagesPerDay: Math.max(1, Math.min(999999, Number(body.limits.maxEmbossPagesPerDay) || 999999)),
            enforcePersonalWatermark: false,
          }
        : { ...template.limits };

    // Handle optional Organization / Institutional License synchronization in the same unified form
    const includeOrgLicense = Boolean(body.includeOrganizationLicense);
    const allowedPlans: InstitutionalLicensePlan[] = [
      'Personal Pro Plan (PKR 50,000/yr)',
      'NGO Plan — Organizations for the Blind (PKR 100,000/yr)',
      'Commercial Market Plan (PKR 150,000/yr)',
      'Pay-As-You-Go Book Conversion',
      'International Custom Quote',
      'School / Institute',
      'University / College',
      'Bank / Enterprise',
      'Braille Press',
    ];
    const orgPlan: InstitutionalLicensePlan = allowedPlans.includes(body.organizationPlan)
      ? body.organizationPlan
      : existingUser?.organizationPlan || 'Personal Pro Plan (PKR 50,000/yr)';
    const orgMaxSeats = Math.max(1, Math.min(10000, Number(body.organizationMaxSeats) || existingUser?.organizationMaxSeats || 25));
    const orgExpiresAt =
      typeof body.organizationExpiresAt === 'string' && body.organizationExpiresAt.trim()
        ? body.organizationExpiresAt.trim()
        : '2028-12-31';

    let linkedLicenseRecord: InstitutionalLicenseRecord | undefined;
    if (includeOrgLicense) {
      const effectiveOrgName = organizationName || `${fullName} (${orgPlan})`;
      const existingLicId = existingUser?.organizationLicenseId;
      linkedLicenseRecord = existingLicId
        ? adminSystemConfig.licenses.find((l) => l.id === existingLicId)
        : adminSystemConfig.licenses.find((l) => l.code.toLowerCase() === assignedCode.toLowerCase());

      if (linkedLicenseRecord) {
        linkedLicenseRecord.code = assignedCode;
        linkedLicenseRecord.organization = effectiveOrgName;
        linkedLicenseRecord.plan = orgPlan;
        linkedLicenseRecord.maxSeats = orgMaxSeats;
        linkedLicenseRecord.expiresAt = orgExpiresAt;
        linkedLicenseRecord.active = requestedStatus === 'active';
      } else {
        linkedLicenseRecord = {
          id: `lic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          code: assignedCode,
          organization: effectiveOrgName,
          plan: orgPlan,
          maxSeats: orgMaxSeats,
          expiresAt: orgExpiresAt,
          active: requestedStatus === 'active',
          createdAt: nowIso,
        };
        adminSystemConfig.licenses.unshift(linkedLicenseRecord);
      }
      persistAdminConfigToTmp();
    } else if (existingUser?.organizationLicenseId && body.removeOrganizationLicense === true) {
      adminSystemConfig.licenses = adminSystemConfig.licenses.filter(
        (l) => l.id !== existingUser.organizationLicenseId
      );
      persistAdminConfigToTmp();
    }

    let savedUser: RegisteredSBrailleUser;
    let eventType: AdminEmailEventType = 'approved-or-created';

    if (existingUser) {
      eventType = existingUser.profileId !== profileId ? 'upgraded-or-updated' : 'license-assigned';
      existingUser.fullName = fullName;
      existingUser.username = username;
      existingUser.email = email;
      existingUser.countryCode = cleanCode;
      existingUser.whatsappNumber = rawWhatsapp;
      existingUser.fullWhatsapp = fullWhatsapp;
      existingUser.emailVerified = emailVerified;
      if (emailVerified) {
        existingUser.emailVerificationCode = '';
      }
      if (password) {
        const newSalt = crypto.randomBytes(16).toString('hex');
        const newHash = scryptHashPassword(password, newSalt);
        existingUser.passwordSalt = newSalt;
        existingUser.passwordHash = newHash;

        // If owner account password/username was updated, sync Admin Panel credentials too
        if (existingUser.isMasterAccount || existingUser.id === MASTER_USER_ID) {
          claimedAdminCredential = {
            username,
            salt: newSalt,
            hashHex: newHash,
            claimedAt: nowIso,
          };
          persistClaimedAdminCredential(claimedAdminCredential);
        }
      } else if (existingUser.isMasterAccount && claimedAdminCredential && claimedAdminCredential.username !== username) {
        claimedAdminCredential.username = username;
        persistClaimedAdminCredential(claimedAdminCredential);
      }

      existingUser.accountType = accountType;
      existingUser.organizationName = organizationName;
      existingUser.cityCountry = cityCountry;
      existingUser.messageForShahid = messageForShahid;
      existingUser.adminNotes = adminNotes;
      existingUser.status = existingUser.isMasterAccount ? 'active' : requestedStatus;
      if (existingUser.status === 'active') {
        existingUser.bannedUntil = null;
        existingUser.banReason = '';
      }
      existingUser.profileId = existingUser.isMasterAccount ? 'full-access' : profileId;
      existingUser.proUpgradeStatus = proUpgradeStatus;
      existingUser.durationValue = durationValue;
      existingUser.durationUnit = effectiveDurationUnit;
      existingUser.accessGrantedAt = nowIso;
      existingUser.accessExpiresAt = calculateExpirationIsoFromDuration(nowIso, durationValue, effectiveDurationUnit);
      existingUser.features = mergedFeatures;
      existingUser.limits = mergedLimits;
      existingUser.accessCode = assignedCode;
      if (linkedLicenseRecord) {
        existingUser.organizationLicenseId = linkedLicenseRecord.id;
        existingUser.organizationPlan = linkedLicenseRecord.plan;
        existingUser.organizationMaxSeats = linkedLicenseRecord.maxSeats;
      } else if (allowedPlans.includes(body.organizationPlan)) {
        existingUser.organizationPlan = orgPlan;
        existingUser.organizationMaxSeats = orgMaxSeats;
      }
      if (body.resetDailyQuotas === true) {
        existingUser.exportsTodayCount = 0;
        existingUser.embossPagesTodayCount = 0;
        existingUser.lastQuotaDate = getCurrentPktDateString();
      }
      savedUser = existingUser;
    } else {
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = scryptHashPassword(password, salt);
      savedUser = {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userToken: `utok_${crypto.randomBytes(24).toString('hex')}`,
        username,
        passwordSalt: salt,
        passwordHash,
        emailVerified,
        emailVerificationCode: '',
        fullName,
        countryCode: cleanCode,
        whatsappNumber: rawWhatsapp,
        fullWhatsapp,
        email,
        accountType,
        organizationName,
        cityCountry,
        messageForShahid,
        requestType: profileId === 'full-access' ? 'ask-to-join' : 'try-before-buy',
        status: requestedStatus,
        profileId,
        proUpgradeStatus,
        proUpgradeRequestedAt: null,
        proUpgradeMessage: '',
        organizationLicenseId: linkedLicenseRecord?.id,
        organizationPlan: linkedLicenseRecord?.plan || (allowedPlans.includes(body.organizationPlan) ? orgPlan : undefined),
        organizationMaxSeats: linkedLicenseRecord?.maxSeats || (allowedPlans.includes(body.organizationPlan) ? orgMaxSeats : undefined),
        durationValue,
        durationUnit: effectiveDurationUnit,
        accessGrantedAt: nowIso,
        accessExpiresAt: calculateExpirationIsoFromDuration(nowIso, durationValue, effectiveDurationUnit),
        bannedUntil: null,
        banReason: '',
        features: mergedFeatures,
        limits: mergedLimits,
        createdAt: nowIso,
        lastActiveAt: nowIso,
        totalActiveSeconds: 0,
        sessionCount: 0,
        exportsTodayCount: 0,
        embossPagesTodayCount: 0,
        lastQuotaDate: getCurrentPktDateString(),
        deviceInfo: {
          ipAddress: 'Configured by Admin (/controls)',
          userAgent: 'Unified Admin Portal',
          platformOs: 'All Platforms',
          browserName: 'All Browsers',
          screenResolution: 'Standard',
          language: 'en/ur',
          timezone: 'Asia/Karachi',
        },
        adminNotes,
        accessCode: assignedCode,
      };
      registeredUsers.unshift(savedUser);
    }

    if (savedUser.id && deletedUserIds.has(savedUser.id)) {
      deletedUserIds.delete(savedUser.id);
      persistDeletedUserIds();
    }
    persistUsersStore();

    const customNoteParts: string[] = [];
    customNoteParts.push(`Username for Sign-In: @${savedUser.username}`);
    if (password) {
      customNoteParts.push(`Your Password has been configured by the Administrator.`);
    }
    if (linkedLicenseRecord) {
      customNoteParts.push(
        `Organization License Included: ${linkedLicenseRecord.organization} (${linkedLicenseRecord.plan}, ${linkedLicenseRecord.maxSeats} seats, Code: ${linkedLicenseRecord.code}, Valid until ${linkedLicenseRecord.expiresAt}).`
      );
    }
    if (adminNotes) {
      customNoteParts.push(`Admin Note: ${adminNotes}`);
    }

    let emailAlert: AdminEmailAlertRecord | null = null;
    if (body.sendNotificationEmail !== false) {
      emailAlert = await dispatchLicenseLifecycleEmailToUserAndAdmin(
        savedUser,
        eventType,
        customNoteParts.join('\n')
      );
    }

    appendAdminAudit(
      actor,
      existingUser
        ? 'Updated Account / Pro Upgrade / License via Unified Admin Form'
        : 'Created Account & License via Unified Admin Form',
      `${savedUser.fullName} (@${savedUser.username}, ${savedUser.email}, ${savedUser.fullWhatsapp}): Plan=${savedUser.profileId}, ProStatus=${savedUser.proUpgradeStatus}, Code=${savedUser.accessCode}${
        linkedLicenseRecord ? `, OrgLicense=${linkedLicenseRecord.organization} (${linkedLicenseRecord.maxSeats} seats)` : ''
      }.`,
      'success'
    );

    res.json({
      ok: true,
      user: sanitizeUserForClient(savedUser),
      users: registeredUsers.map((u) => sanitizeUserForClient(u)),
      usersVault: registeredUsers,
      deletedUserIds: Array.from(deletedUserIds),
      licenses: adminSystemConfig.licenses,
      config: sanitizeAdminConfigForClient(adminSystemConfig),
      emailAlert,
      emailAlerts: emailAlertOutbox,
      auditLog: adminAuditLog,
    });
  });

  app.put('/api/admin/profile-templates', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    if (typeof req.body?.requireWelcomeScreenGate === 'boolean') {
      adminSystemConfig.requireWelcomeScreenGate = req.body.requireWelcomeScreenGate;
    }
    if (typeof req.body?.alertRecipientEmail === 'string' && req.body.alertRecipientEmail.trim()) {
      adminSystemConfig.alertRecipientEmail = req.body.alertRecipientEmail.trim().slice(0, 140);
    }
    if (req.body?.profileTemplates && typeof req.body.profileTemplates === 'object') {
      adminSystemConfig.profileTemplates = {
        ...DEFAULT_USER_PROFILE_TEMPLATES,
        ...req.body.profileTemplates,
      };
    }
    persistAdminConfigToTmp();
    appendAdminAudit(
      actor,
      'Updated Welcome Gate & User Profile Templates',
      `Welcome Screen Gate: ${adminSystemConfig.requireWelcomeScreenGate ? 'Enabled' : 'Disabled'}, Alert Email: ${adminSystemConfig.alertRecipientEmail}.`,
      'success'
    );
    res.json({
      ok: true,
      config: sanitizeAdminConfigForClient(adminSystemConfig),
      auditLog: adminAuditLog,
    });
  });

  /**
   * One-Click Toggle for Subscription & Welcome Screen Gate.
   * When turned OFF (requireWelcomeScreenGate = false), users skip the Welcome Screen
   * and open SBraille directly in the clean account-free layout.
   */
  app.post('/api/admin/toggle-subscription', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const nextState =
      typeof req.body?.enabled === 'boolean'
        ? req.body.enabled
        : !adminSystemConfig.requireWelcomeScreenGate;

    adminSystemConfig.requireWelcomeScreenGate = nextState;
    persistAdminConfigToTmp();

    appendAdminAudit(
      actor,
      nextState
        ? 'Turned ON Subscription & Welcome Screen Gate'
        : 'Turned OFF Subscription & Welcome Screen Gate (Direct Account-Free Layout)',
      nextState
        ? 'Subscription system and Welcome Screen registration gate are now ON. Users sign in or register on launch.'
        : 'Subscription system and Welcome Screen gate are now OFF. Users skip the Welcome Screen and open SBraille directly without an account.',
      'success'
    );

    res.json({
      ok: true,
      requireWelcomeScreenGate: adminSystemConfig.requireWelcomeScreenGate,
      config: sanitizeAdminConfigForClient(adminSystemConfig),
      auditLog: adminAuditLog,
    });
  });

  /**
   * Re-send / Retry any email alert in the Admin Outbox to both User and Admin.
   */
  app.post('/api/admin/email/retry/:id', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const record = emailAlertOutbox.find((a) => a.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Email alert record not found in outbox.' });
      return;
    }

    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const userEmail = record.userEmail || record.ccEmail || adminEmail;
    const recipients =
      Array.isArray(record.recipientList) && record.recipientList.length > 0
        ? record.recipientList
        : Array.from(new Set([userEmail, adminEmail].filter(Boolean)));

    const bodyHtml =
      record.bodyHtml || buildExecutiveHtmlEmail(record.subject, record.bodyText);

    const deliveryResult = await deliverEmailThroughConfiguredProviders({
      recipients,
      adminEmail,
      userEmail,
      userFullName: record.userFullName,
      userWhatsapp: record.userWhatsapp,
      subject: record.subject,
      bodyText: record.bodyText,
      bodyHtml,
      eventType: record.eventType || 'license-assigned',
    });

    record.deliveryStatus = deliveryResult.deliveryStatus;
    record.deliveryDetail = `[Re-Sent at ${formatPktTimestampForEmail(new Date().toISOString())}] ${deliveryResult.deliveryDetail}`;
    record.providerUsed = deliveryResult.providerUsed;
    record.bodyHtml = bodyHtml;
    persistEmailAlertsOutbox();

    appendAdminAudit(
      actor,
      'Re-Sent Official Email from Admin Outbox',
      `Re-dispatched "${record.subject}" to ${recipients.join(' & ')} (${deliveryResult.providerUsed}).`,
      'success'
    );

    res.json({
      ok: true,
      emailAlert: record,
      alert: record,
      emailAlerts: emailAlertOutbox,
      auditLog: adminAuditLog,
    });
  });

  /**
   * Save live Brevo / Resend / SMTP / Webhook email delivery settings from the Admin Control Panel (/controls).
   * Never echoes raw API keys or SMTP passwords back to the browser.
   */
  app.put('/api/admin/email/settings', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const body = req.body || {};

    if (typeof body.alertRecipientEmail === 'string' && body.alertRecipientEmail.trim()) {
      adminSystemConfig.alertRecipientEmail = body.alertRecipientEmail.trim().toLowerCase().slice(0, 140);
    }

    const currentSettings = adminSystemConfig.emailSettings || { ...DEFAULT_ADMIN_EMAIL_SETTINGS };
    const nextBrevoKey =
      body.clearBrevoApiKey === true
        ? ''
        : typeof body.brevoApiKey === 'string' && body.brevoApiKey.trim()
        ? body.brevoApiKey.trim().slice(0, 240)
        : currentSettings.brevoApiKey || '';
    const nextResendKey =
      body.clearResendApiKey === true
        ? ''
        : typeof body.resendApiKey === 'string' && body.resendApiKey.trim()
        ? body.resendApiKey.trim().slice(0, 200)
        : currentSettings.resendApiKey || '';
    const nextSmtpPass =
      body.clearSmtpPass === true
        ? ''
        : typeof body.smtpPass === 'string' && body.smtpPass.trim()
        ? body.smtpPass.trim().slice(0, 200)
        : currentSettings.smtpPass || '';

    const nextSettings: AdminEmailSettings = {
      brevoApiKey: nextBrevoKey,
      brevoSenderEmail:
        typeof body.brevoSenderEmail === 'string' && body.brevoSenderEmail.trim()
          ? body.brevoSenderEmail.trim().toLowerCase().slice(0, 140)
          : currentSettings.brevoSenderEmail || adminSystemConfig.alertRecipientEmail || 'rjssz@live.com',
      smtpHost:
        typeof body.smtpHost === 'string' ? body.smtpHost.trim().slice(0, 140) : currentSettings.smtpHost,
      smtpPort: Math.max(1, Math.min(65535, Number(body.smtpPort) || currentSettings.smtpPort || 587)),
      smtpSecure:
        typeof body.smtpSecure === 'boolean' ? body.smtpSecure : Boolean(currentSettings.smtpSecure),
      smtpUser:
        typeof body.smtpUser === 'string' ? body.smtpUser.trim().slice(0, 140) : currentSettings.smtpUser,
      smtpPass: nextSmtpPass,
      smtpFrom:
        typeof body.smtpFrom === 'string' && body.smtpFrom.trim()
          ? body.smtpFrom.trim().slice(0, 180)
          : currentSettings.smtpFrom || 'SBraille Team <rjssz@live.com>',
      resendApiKey: nextResendKey,
      webhookUrl:
        typeof body.webhookUrl === 'string'
          ? body.webhookUrl.trim().slice(0, 300)
          : currentSettings.webhookUrl,
      enableDirectMxDelivery:
        typeof body.enableDirectMxDelivery === 'boolean'
          ? body.enableDirectMxDelivery
          : currentSettings.enableDirectMxDelivery !== false,
    };

    adminSystemConfig.emailSettings = nextSettings;
    persistAdminConfigToTmp();

    const eff = getEffectiveEmailSettings();
    const verifyProvider: string =
      typeof body.verifyProvider === 'string'
        ? body.verifyProvider
        : body.verifyConnection === true
        ? 'smtp'
        : '';

    let smtpVerifyMessage = '';
    let smtpVerifyOk = false;

    if (verifyProvider === 'brevo') {
      if (!eff.brevoApiKey) {
        smtpVerifyOk = false;
        smtpVerifyMessage = 'Enter your Brevo API key (starts with xkeysib-) first.';
      } else {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
          const r = await fetch('https://api.brevo.com/v3/account', {
            method: 'GET',
            signal: controller.signal,
            headers: { 'api-key': eff.brevoApiKey, Accept: 'application/json' },
          });
          if (r.ok) {
            const info = (await r.json().catch(() => ({}))) as { email?: string };
            smtpVerifyOk = true;
            smtpVerifyMessage = `Brevo API connected successfully${info.email ? ` (${info.email})` : ''}! Make sure "${eff.brevoSenderEmail}" is verified under Senders in Brevo, then click Send Test Email.`;
          } else {
            smtpVerifyOk = false;
            smtpVerifyMessage = `Brevo API check returned HTTP ${r.status}. Double-check your Brevo API key (v3 key starting with xkeysib-).`;
          }
        } catch (err: unknown) {
          smtpVerifyOk = false;
          smtpVerifyMessage = `Could not reach Brevo API: ${err instanceof Error ? err.message : 'Network error'}`;
        } finally {
          clearTimeout(timer);
        }
      }
    } else if (verifyProvider === 'resend') {
      if (!eff.resendApiKey) {
        smtpVerifyOk = false;
        smtpVerifyMessage = 'Enter your Resend API key (starts with re_) first.';
      } else {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
          const r = await fetch('https://api.resend.com/domains', {
            method: 'GET',
            signal: controller.signal,
            headers: { Authorization: `Bearer ${eff.resendApiKey}` },
          });
          if (r.ok) {
            const info = (await r.json().catch(() => ({}))) as {
              data?: Array<{ name?: string; status?: string }>;
            };
            const verifiedDomains = (info.data || []).filter((d) => d.status === 'verified');
            smtpVerifyOk = true;
            smtpVerifyMessage =
              verifiedDomains.length > 0
                ? `Resend API connected! Verified domain(s): ${verifiedDomains.map((d) => d.name).join(', ')}.`
                : 'Resend API key is valid, but no custom domain is verified yet. Without a verified domain, Resend only sends to your own Resend account email (use Brevo if you do not own a custom domain).';
          } else {
            smtpVerifyOk = false;
            smtpVerifyMessage = `Resend API check returned HTTP ${r.status}. Double-check your Resend API key.`;
          }
        } catch (err: unknown) {
          smtpVerifyOk = false;
          smtpVerifyMessage = `Could not reach Resend API: ${err instanceof Error ? err.message : 'Network error'}`;
        } finally {
          clearTimeout(timer);
        }
      }
    } else if (verifyProvider === 'smtp' && eff.smtpHost && eff.smtpUser && eff.smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: eff.smtpHost,
          port: eff.smtpPort,
          secure: eff.smtpSecure || eff.smtpPort === 465,
          connectionTimeout: 8000,
          greetingTimeout: 8000,
          auth: {
            user: eff.smtpUser,
            pass: eff.smtpPass.replace(/\s+/g, ''),
          },
          tls: {
            rejectUnauthorized: true,
          },
        });
        await transporter.verify();
        smtpVerifyOk = true;
        smtpVerifyMessage = `SMTP connection to ${eff.smtpHost}:${eff.smtpPort} verified successfully!`;
      } catch (err: unknown) {
        smtpVerifyOk = false;
        smtpVerifyMessage = `SMTP verification failed: ${err instanceof Error ? err.message : String(err)}`;
      }
    }

    const telemetry = computeTelemetrySummary();
    appendAdminAudit(
      actor,
      'Updated Email Delivery Provider Settings',
      `Active Provider: ${telemetry.emailProviderStatus?.activeProviderLabel}. Admin Recipient: ${adminSystemConfig.alertRecipientEmail}.${
        smtpVerifyMessage ? ` ${smtpVerifyMessage}` : ''
      }`,
      smtpVerifyMessage && !smtpVerifyOk ? 'warning' : 'success'
    );

    res.json({
      ok: true,
      config: sanitizeAdminConfigForClient(adminSystemConfig),
      telemetry,
      smtpVerifyOk,
      smtpVerifyMessage,
      auditLog: adminAuditLog,
    });
  });

  /**
   * Send a 1-click Test Email from the Admin Panel to verify the email sending system.
   */
  app.post('/api/admin/email/test', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const targetRecipient =
      typeof req.body?.toEmail === 'string' && req.body.toEmail.trim()
        ? req.body.toEmail.trim().toLowerCase()
        : adminEmail;

    const recipients = Array.from(new Set([targetRecipient, adminEmail].filter(Boolean)));
    const nowIso = new Date().toISOString();
    const providerStatus = getEmailProviderConfigStatus();
    const subject = `SBraille email check — ${formatPktTimestampForEmail(nowIso)}`;

    const bodyText = [
      `Hi Shahid,`,
      `Assalam-o-Alaikum,`,
      ``,
      `Your SBraille email delivery check ran successfully. Here is the current status:`,
      ``,
      `• Active provider: ${providerStatus.activeProviderLabel}`,
      `• Admin recipient: ${adminEmail}`,
      `• Sent to: ${recipients.join(' & ')}`,
      `• Time (PKT): ${formatPktTimestampForEmail(nowIso)}`,
      ``,
      `Sign-up codes, welcome messages, password resets, upgrade requests, and plan updates are ready to go.`,
      ``,
      `Warm regards,\nSBraille Team`,
    ].join('\n');

    const bodyHtml = buildExecutiveHtmlEmail(
      subject,
      bodyText,
      undefined,
      'Email Delivery Check'
    );

    const deliveryResult = await deliverEmailThroughConfiguredProviders({
      recipients,
      adminEmail,
      userEmail: targetRecipient,
      userFullName: 'Shahid Sohail Zafar (Admin Test)',
      userWhatsapp: '+923005155202',
      subject,
      bodyText,
      bodyHtml,
      eventType: 'test-email',
    });

    const record: AdminEmailAlertRecord = {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      toEmail: adminEmail,
      ccEmail: targetRecipient,
      recipientList: recipients,
      eventType: 'test-email',
      subject,
      bodyText,
      bodyHtml,
      providerUsed: deliveryResult.providerUsed,
      userId: MASTER_USER_ID,
      userFullName: 'Shahid Sohail Zafar (Email System Test)',
      userEmail: targetRecipient,
      userWhatsapp: '+923005155202',
      requestType: 'ask-to-join',
      ipAddress: 'Admin Portal (/controls)',
      deviceSummary: providerStatus.activeProviderLabel,
      createdAt: nowIso,
      deliveryStatus: deliveryResult.deliveryStatus,
      deliveryDetail: deliveryResult.deliveryDetail,
    };

    emailAlertOutbox.unshift(record);
    if (emailAlertOutbox.length > 200) emailAlertOutbox.length = 200;
    persistEmailAlertsOutbox();

    appendAdminAudit(
      actor,
      deliveryResult.deliveryStatus === 'dispatched'
        ? 'Dispatched Test Verification Email'
        : 'Test Verification Email Queued',
      deliveryResult.deliveryStatus === 'dispatched'
        ? `Delivered test email to ${recipients.join(' & ')} via ${deliveryResult.providerUsed}.`
        : `Test email queued in Admin Outbox (${deliveryResult.providerUsed}).`,
      deliveryResult.deliveryStatus === 'dispatched' ? 'success' : 'warning'
    );

    res.json({
      ok: true,
      deliveryStatus: deliveryResult.deliveryStatus,
      providerUsed: deliveryResult.providerUsed,
      emailAlert: record,
      alert: record,
      emailAlerts: emailAlertOutbox,
      auditLog: adminAuditLog,
    });
  });

  /**
   * Legacy FormSubmit Relay endpoint intentionally retired so users never receive
   * unprofessional "Someone just submitted your form..." wrappers or third-party links.
   */
  app.post('/api/admin/email/activate-relay', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    appendAdminAudit(
      actor,
      'Email Relay Info Requested',
      'Third-party form relay (FormSubmit) is permanently disabled to keep all SBraille emails cleanly branded with exact subjects. Use Authenticated SMTP (Gmail/Outlook) or Resend API.',
      'warning'
    );
    res.json({
      ok: true,
      retired: true,
      results: [
        {
          email: adminSystemConfig.alertRecipientEmail || 'rjssz@live.com',
          ok: true,
          status: 'use-authenticated-smtp-or-resend',
          message:
            'Third-party form relays (FormSubmit) were permanently removed so users never receive "Someone just submitted your form..." messages or external links. Configure Gmail App Password, Outlook SMTP, or a free Resend API Key below for 100% branded emails with exact subjects.',
        },
      ],
      auditLog: adminAuditLog,
    });
  });

  /**
   * Compose and dispatch a custom official email from the Admin Panel to any user or email address
   * (automatically sending a copy to rjssz@live.com as well).
   */
  app.post('/api/admin/email/send-custom', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const adminEmail = adminSystemConfig.alertRecipientEmail || 'rjssz@live.com';
    const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const matchedUser = userId ? registeredUsers.find((u) => u.id === userId) : undefined;

    const toUserEmail =
      (typeof req.body?.toEmail === 'string' && req.body.toEmail.trim().toLowerCase()) ||
      matchedUser?.email ||
      '';
    if (!toUserEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toUserEmail)) {
      res.status(400).json({ error: 'Please provide a valid recipient E-Mail ID.' });
      return;
    }

    const recipientName =
      (typeof req.body?.recipientName === 'string' && req.body.recipientName.trim()) ||
      matchedUser?.fullName ||
      'SBraille User';
    const customSubject =
      typeof req.body?.subject === 'string' && req.body.subject.trim()
        ? req.body.subject.trim().slice(0, 200)
        : `Message from Shahid Sohail Zafar — SBraille`;
    const rawMsg =
      typeof req.body?.message === 'string' && req.body.message.trim()
        ? req.body.message
        : typeof req.body?.messageBody === 'string' && req.body.messageBody.trim()
        ? req.body.messageBody
        : '';
    const customMessage = rawMsg.trim().slice(0, 8000);

    if (!customMessage) {
      res.status(400).json({ error: 'Please enter the email message body to send.' });
      return;
    }

    const includeLicenseFlag =
      req.body?.includeLicenseSummary !== undefined
        ? req.body.includeLicenseSummary !== false
        : req.body?.includeLicenseDetails !== false;
    const includeLicenseSummary = includeLicenseFlag && Boolean(matchedUser);
    const signCode = matchedUser?.accessCode || matchedUser?.username || undefined;
    const planName = matchedUser ? getProfilePlanDisplayName(matchedUser.profileId) : undefined;

    const bodyLines: string[] = [
      `Dear ${recipientName},`,
      `Assalam-o-Alaikum and warm greetings from SBraille v1.0!`,
      ``,
      customMessage,
    ];

    if (includeLicenseSummary && matchedUser) {
      const expiresPkt =
        matchedUser.durationUnit === 'unlimited' || !matchedUser.accessExpiresAt
          ? 'Unlimited Lifetime Validity (Never Expires)'
          : `${formatPktTimestampForEmail(matchedUser.accessExpiresAt)} (${matchedUser.durationValue} ${matchedUser.durationUnit})`;
      bodyLines.push(
        ``,
        `------------------------------------------------------------------------`,
        `YOUR ACTIVE SBRAILLE V1.0 ACCOUNT & LICENSE DETAILS`,
        `------------------------------------------------------------------------`,
        `• Username for Sign-In        : @${matchedUser.username || matchedUser.email}`,
        `• Reference / License Code    : ${matchedUser.accessCode || 'Assigned'}`,
        `• Full Name                   : ${matchedUser.fullName}`,
        `• Registered E-Mail           : ${matchedUser.email}`,
        `• WhatsApp Number             : ${matchedUser.fullWhatsapp}`,
        `• Active License Plan         : ${planName}`,
        `• License Validity (PKT)      : ${expiresPkt}`
      );
    }

    bodyLines.push(
      ``,
      `------------------------------------------------------------------------`,
      `Warm regards,`,
      `Shahid Sohail Zafar`,
      `Lead Developer & Author, SBraille v1.0 — Every dot, on every device, every where.`,
      `Official Website: https://sbraille.github.io/`,
      `Official E-Mail: rjssz@live.com • WhatsApp: +92 300 5155202`,
      `Sent on: ${formatPktTimestampForEmail(new Date().toISOString())}`
    );

    const bodyText = bodyLines.join('\n');
    const bodyHtml = buildExecutiveHtmlEmail(customSubject, bodyText, signCode, planName);
    const recipients = Array.from(new Set([toUserEmail, adminEmail].filter(Boolean)));

    const deliveryResult = await deliverEmailThroughConfiguredProviders({
      recipients,
      adminEmail,
      userEmail: toUserEmail,
      userFullName: recipientName,
      userWhatsapp: matchedUser?.fullWhatsapp || '+923005155202',
      signCode,
      planName,
      subject: customSubject,
      bodyText,
      bodyHtml,
      eventType: 'custom-email',
    });

    const record: AdminEmailAlertRecord = {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      toEmail: adminEmail,
      ccEmail: toUserEmail,
      recipientList: recipients,
      eventType: 'custom-email',
      subject: customSubject,
      bodyText,
      bodyHtml,
      providerUsed: deliveryResult.providerUsed,
      userId: matchedUser?.id || 'custom-recipient',
      userFullName: recipientName,
      userEmail: toUserEmail,
      userWhatsapp: matchedUser?.fullWhatsapp || '—',
      requestType: matchedUser?.requestType || 'ask-to-join',
      ipAddress: 'Admin Portal (/controls)',
      deviceSummary: `Custom Admin Email (${deliveryResult.providerUsed})`,
      createdAt: new Date().toISOString(),
      deliveryStatus: deliveryResult.deliveryStatus,
      deliveryDetail: deliveryResult.deliveryDetail,
    };

    emailAlertOutbox.unshift(record);
    if (emailAlertOutbox.length > 200) emailAlertOutbox.length = 200;
    persistEmailAlertsOutbox();

    appendAdminAudit(
      actor,
      'Dispatched Custom Official Email to User & Admin',
      `Sent "${customSubject}" to ${recipients.join(' & ')} (${deliveryResult.providerUsed}).`,
      'success'
    );

    res.json({
      ok: true,
      emailAlert: record,
      alert: record,
      emailAlerts: emailAlertOutbox,
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/users', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 120) : '';
    const countryCode = typeof req.body?.countryCode === 'string' ? req.body.countryCode.trim().slice(0, 12) : '+92';
    const whatsappNumber =
      typeof req.body?.whatsappNumber === 'string' ? req.body.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 140) : '';
    const profileId: UserProfilePresetId = ['personal-trial', 'personal-free', 'full-access', 'custom'].includes(
      req.body?.profileId
    )
      ? req.body.profileId
      : 'full-access';
    const durationValue = Math.max(1, Number(req.body?.durationValue) || 1);
    const durationUnit: AccessDurationUnit = ['days', 'weeks', 'months', 'years', 'unlimited'].includes(
      req.body?.durationUnit
    )
      ? req.body.durationUnit
      : profileId === 'personal-trial'
      ? 'unlimited'
      : 'years';

    if (!fullName || !email) {
      res.status(400).json({ error: 'Full Name and E-Mail ID are required to create a user.' });
      return;
    }

    const rawCustomCode =
      typeof req.body?.accessCode === 'string'
        ? req.body.accessCode.trim().replace(/\s+/g, '-').slice(0, 48)
        : '';

    if (rawCustomCode && isAccessCodeTaken(rawCustomCode)) {
      res.status(409).json({
        error: `The Sign-In / License Code "${rawCustomCode}" is already assigned to another user or license. Please choose a different code or click Generate Easy Code.`,
      });
      return;
    }

    const assignedCode = rawCustomCode || generateEasyAccessCode(fullName);
    const templates = adminSystemConfig.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
    const template = templates[profileId] || DEFAULT_USER_PROFILE_TEMPLATES['full-access'];
    const nowIso = new Date().toISOString();
    const cleanCode = countryCode.startsWith('+') ? countryCode : `+${countryCode.replace(/[^0-9]/g, '') || '92'}`;
    const fullWhatsapp = `${cleanCode}${whatsappNumber.replace(/^0+/, '')}`;
    const effectiveDurationUnit: AccessDurationUnit =
      profileId === 'personal-trial' ? 'unlimited' : durationUnit;

    const newUser: RegisteredSBrailleUser = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userToken: `utok_${crypto.randomBytes(24).toString('hex')}`,
      fullName,
      countryCode: cleanCode,
      whatsappNumber,
      fullWhatsapp,
      email,
      requestType: 'ask-to-join',
      status: 'active',
      profileId,
      durationValue,
      durationUnit: effectiveDurationUnit,
      accessGrantedAt: nowIso,
      accessExpiresAt: calculateExpirationIsoFromDuration(nowIso, durationValue, effectiveDurationUnit),
      bannedUntil: null,
      banReason: '',
      features: req.body?.features ? { ...template.features, ...req.body.features } : { ...template.features },
      limits: req.body?.limits ? { ...template.limits, ...req.body.limits } : { ...template.limits },
      createdAt: nowIso,
      lastActiveAt: nowIso,
      totalActiveSeconds: 0,
      sessionCount: 0,
      exportsTodayCount: 0,
      embossPagesTodayCount: 0,
      lastQuotaDate: getCurrentPktDateString(),
      deviceInfo: {
        ipAddress: 'Pre-authorized by Admin',
        userAgent: 'Admin Portal',
        platformOs: 'Any',
        browserName: 'Any',
        screenResolution: '—',
        language: 'en/ur',
        timezone: 'Asia/Karachi',
      },
      adminNotes: String(req.body?.adminNotes || 'Created and approved by administrator').slice(0, 300),
      accessCode: assignedCode,
    };

    registeredUsers.unshift(newUser);
    persistUsersStore();

    const emailAlert = await dispatchLicenseLifecycleEmailToUserAndAdmin(
      newUser,
      'approved-or-created',
      typeof req.body?.adminNotes === 'string' && req.body.adminNotes.trim()
        ? req.body.adminNotes.trim()
        : undefined
    );

    appendAdminAudit(
      actor,
      'Created & Approved User Account + Dispatched License Email',
      `Added ${fullName} (${email}, ${fullWhatsapp}) with Sign-In Code "${assignedCode}" and profile "${profileId}" for ${
        effectiveDurationUnit === 'unlimited' ? 'Unlimited duration' : `${durationValue} ${effectiveDurationUnit}`
      }. Confirmation email sent to ${email} and ${emailAlert.toEmail}.`,
      'success'
    );

    res.json({
      ok: true,
      user: newUser,
      users: registeredUsers,
      emailAlert,
      emailAlerts: emailAlertOutbox,
      auditLog: adminAuditLog,
    });
  });

  app.put('/api/admin/users/:id', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const user = registeredUsers.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User record not found.' });
      return;
    }

    const body = req.body || {};
    const prevStatus = user.status;
    const prevProfileId = user.profileId;
    const prevAccessCode = user.accessCode || '';
    const prevDurationUnit = user.durationUnit;
    const prevDurationValue = user.durationValue;

    if (!user.isMasterAccount && typeof body.accessCode === 'string') {
      const candidateCode = body.accessCode.trim().replace(/\s+/g, '-').slice(0, 48);
      if (!candidateCode) {
        user.accessCode = generateEasyAccessCode(user.fullName, registeredUsers, user.id);
      } else {
        if (isAccessCodeTaken(candidateCode, user.id)) {
          res.status(409).json({
            error: `The Sign-In / License Code "${candidateCode}" is already in use by another user or license key. Please choose a unique code.`,
          });
          return;
        }
        user.accessCode = candidateCode;
      }
    }

    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      user.fullName = body.fullName.trim().slice(0, 120);
    }
    if (typeof body.email === 'string' && body.email.trim()) {
      user.email = body.email.trim().toLowerCase().slice(0, 140);
    }
    if (typeof body.fullWhatsapp === 'string' && body.fullWhatsapp.trim()) {
      user.fullWhatsapp = body.fullWhatsapp.trim().slice(0, 40);
    }
    if (['active', 'pending-approval', 'banned', 'expired'].includes(body.status)) {
      user.status = body.status;
      if (body.status === 'active') {
        user.bannedUntil = null;
        user.banReason = '';
      }
    }

    if (['personal-trial', 'personal-free', 'full-access', 'custom'].includes(body.profileId)) {
      user.profileId = body.profileId;
      if (user.profileId === 'full-access' || user.profileId === 'personal-free') {
        user.proExpiredAndShiftedAt = null;
      }
      if (body.applyPresetDefaults === true) {
        const templates = adminSystemConfig.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
        const tpl = templates[user.profileId] || DEFAULT_USER_PROFILE_TEMPLATES[user.profileId];
        user.features = { ...tpl.features };
        user.limits = { ...tpl.limits };
        user.durationValue = tpl.defaultDurationValue;
        user.durationUnit = tpl.defaultDurationUnit;
      }
    }

    if (body.features && typeof body.features === 'object') {
      user.features = {
        allowBrailleTranslation: Boolean(body.features.allowBrailleTranslation),
        allowFileImport: Boolean(body.features.allowFileImport),
        allowSaveExport: Boolean(body.features.allowSaveExport),
        allowProofreadPdf: Boolean(body.features.allowProofreadPdf),
        allowPefExport: Boolean(body.features.allowPefExport),
        allowHardwareEmbossing: Boolean(body.features.allowHardwareEmbossing),
        allowCustomTables: Boolean(body.features.allowCustomTables),
        allowEmbossingDisplayMode:
          body.features.allowEmbossingDisplayMode !== undefined
            ? Boolean(body.features.allowEmbossingDisplayMode)
            : true,
        allowMultiPageBatchExport: Boolean(body.features.allowMultiPageBatchExport),
        allowUnlimitedDisplayCells: Boolean(body.features.allowUnlimitedDisplayCells),
        allowBatchBookConversion: Boolean(body.features.allowBatchBookConversion),
        allowCloudAudioAndTour:
          body.features.allowCloudAudioAndTour !== undefined
            ? Boolean(body.features.allowCloudAudioAndTour)
            : true,
      };
    }

    if (body.limits && typeof body.limits === 'object') {
      user.limits = {
        maxBrailleDisplayCells: Math.max(
          8,
          Math.min(160, Number(body.limits.maxBrailleDisplayCells) || (user.profileId === 'full-access' ? 80 : 32))
        ),
        maxPagesPerDocument: Math.max(1, Math.min(50000, Number(body.limits.maxPagesPerDocument) || 1)),
        maxExportLinesPerPage: Math.max(1, Math.min(1000, Number(body.limits.maxExportLinesPerPage) || 28)),
        maxExportCharsPerLine: Math.max(10, Math.min(1000, Number(body.limits.maxExportCharsPerLine) || 40)),
        maxFileSizeMb: Math.max(1, Math.min(1000, Number(body.limits.maxFileSizeMb) || 15)),
        maxExportsPerDay: Math.max(1, Math.min(999999, Number(body.limits.maxExportsPerDay) || 999999)),
        maxEmbossPagesPerDay: Math.max(1, Math.min(999999, Number(body.limits.maxEmbossPagesPerDay) || 999999)),
        enforcePersonalWatermark: false,
      };
    }

    if (body.resetDailyQuotas === true) {
      user.exportsTodayCount = 0;
      user.embossPagesTodayCount = 0;
      user.lastQuotaDate = getCurrentPktDateString();
    }

    if (
      body.durationUnit &&
      ['minutes', 'hours', 'days', 'weeks', 'months', 'years', 'unlimited'].includes(body.durationUnit)
    ) {
      user.durationUnit = user.isMasterAccount ? 'unlimited' : body.durationUnit;
      user.durationValue = Math.max(1, Number(body.durationValue) || 1);
      const startIso = new Date().toISOString();
      user.accessGrantedAt = startIso;
      user.accessExpiresAt = calculateExpirationIsoFromDuration(
        startIso,
        user.durationValue,
        user.durationUnit
      );
      if (user.status === 'expired' || user.status === 'pending-approval') {
        user.status = 'active';
      }
    }

    if (typeof body.adminNotes === 'string') {
      user.adminNotes = body.adminNotes.slice(0, 400);
    }

    if (!user.accessCode || !user.accessCode.trim()) {
      user.accessCode = generateEasyAccessCode(user.fullName, registeredUsers, user.id);
    }

    persistUsersStore();

    // Determine event type and dispatch dual professional email to User and Admin
    let eventType: AdminEmailEventType = 'upgraded-or-updated';
    if (prevStatus === 'pending-approval' && user.status === 'active') {
      eventType = 'approved-or-created';
    } else if (prevAccessCode !== user.accessCode && prevProfileId === user.profileId) {
      eventType = 'license-assigned';
    } else if (prevProfileId !== user.profileId || prevDurationUnit !== user.durationUnit || prevDurationValue !== user.durationValue) {
      eventType = 'upgraded-or-updated';
    }

    let emailAlert: AdminEmailAlertRecord | null = null;
    if (body.sendNotificationEmail !== false) {
      emailAlert = await dispatchLicenseLifecycleEmailToUserAndAdmin(
        user,
        eventType,
        typeof body.emailCustomNote === 'string' && body.emailCustomNote.trim()
          ? body.emailCustomNote.trim()
          : undefined
      );
    }

    appendAdminAudit(
      actor,
      'Updated User License, Code, Limits & Dispatched Email',
      `User ${user.fullName} (${user.email}, code=${user.accessCode}): status=${user.status}, profile=${user.profileId}, duration=${
        user.durationUnit === 'unlimited' ? 'Unlimited' : `${user.durationValue} ${user.durationUnit}`
      }, maxCells=${user.limits.maxBrailleDisplayCells}, maxPages=${user.limits.maxPagesPerDocument}. Email sent to ${user.email} & ${adminSystemConfig.alertRecipientEmail || 'rjssz@live.com'}.`,
      'success'
    );

    res.json({
      ok: true,
      user,
      users: registeredUsers,
      emailAlert,
      emailAlerts: emailAlertOutbox,
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/users/:id/send-license-email', requireAdminAuth, async (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const user = registeredUsers.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User record not found.' });
      return;
    }
    if (!user.accessCode || !user.accessCode.trim()) {
      user.accessCode = generateEasyAccessCode(user.fullName, registeredUsers, user.id);
      persistUsersStore();
    }
    const customNote =
      typeof req.body?.customNote === 'string' && req.body.customNote.trim()
        ? req.body.customNote.trim().slice(0, 400)
        : undefined;
    const emailAlert = await dispatchLicenseLifecycleEmailToUserAndAdmin(
      user,
      'license-assigned',
      customNote
    );
    appendAdminAudit(
      actor,
      'Dispatched Official License Email to User & Admin',
      `Sent official license & sign-in code (${user.accessCode}) email to ${user.fullName} (${user.email}) and ${emailAlert.toEmail}.`,
      'success'
    );
    res.json({
      ok: true,
      user,
      emailAlert,
      emailAlerts: emailAlertOutbox,
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/users/:id/ban', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const user = registeredUsers.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User record not found.' });
      return;
    }
    if (user.isMasterAccount || user.id === MASTER_USER_ID) {
      res.status(403).json({ error: 'The Master User Account (Shahid Sohail Zafar) is protected and cannot be banned.' });
      return;
    }

    if (req.body?.unban === true) {
      user.status = 'active';
      user.bannedUntil = null;
      user.banReason = '';
      persistUsersStore();
      appendAdminAudit(
        actor,
        'Unbanned User Account',
        `Restored active access for ${user.fullName} (${user.email}).`,
        'success'
      );
      res.json({ ok: true, user, users: registeredUsers, auditLog: adminAuditLog });
      return;
    }

    const value = Math.max(1, Number(req.body?.value) || 24);
    const unit = ['hours', 'days', 'weeks', 'months'].includes(req.body?.unit) ? req.body.unit : 'hours';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 200) : 'Policy violation';

    const until = new Date();
    if (unit === 'hours') until.setHours(until.getHours() + value);
    else if (unit === 'days') until.setDate(until.getDate() + value);
    else if (unit === 'weeks') until.setDate(until.getDate() + value * 7);
    else if (unit === 'months') until.setMonth(until.getMonth() + value);

    user.status = 'banned';
    user.bannedUntil = until.toISOString();
    user.banReason = reason;
    persistUsersStore();

    appendAdminAudit(
      actor,
      'Temporarily Banned User Account',
      `Banned ${user.fullName} (${user.email}, IP ${user.deviceInfo.ipAddress}) for ${value} ${unit} until ${user.bannedUntil}. Reason: ${reason}`,
      'warning'
    );

    res.json({
      ok: true,
      user,
      users: registeredUsers,
      auditLog: adminAuditLog,
    });
  });

  app.delete('/api/admin/users/:id', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const target = registeredUsers.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User record not found.' });
      return;
    }
    if (target.isMasterAccount || target.id === MASTER_USER_ID) {
      res.status(403).json({ error: 'The Master User Account (Shahid Sohail Zafar) is permanent and cannot be deleted.' });
      return;
    }
    deletedUserIds.add(req.params.id);
    persistDeletedUserIds();
    registeredUsers = registeredUsers.filter((u) => u.id !== req.params.id);
    persistUsersStore();

    appendAdminAudit(
      actor,
      'Permanently Removed User Account',
      `Removed user ${target.fullName} (${target.email}, ${target.fullWhatsapp}, IP ${target.deviceInfo.ipAddress}).`,
      'warning'
    );

    res.json({
      ok: true,
      users: registeredUsers.map((u) => sanitizeUserForClient(u)),
      usersVault: registeredUsers,
      deletedUserIds: Array.from(deletedUserIds),
      auditLog: adminAuditLog,
    });
  });

  app.get('/api/admin/files-24h/:id', requireAdminAuth, (req, res) => {
    const activeFiles = pruneAndPersistFiles24h();
    const found = activeFiles.find((f) => f.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'File not found or expired past the 24-hour retention window.' });
      return;
    }
    res.json({ ok: true, file: found });
  });

  app.delete('/api/admin/files-24h/:id', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const target = retainedFiles24h.find((f) => f.id === req.params.id);
    retainedFiles24h = retainedFiles24h.filter((f) => f.id !== req.params.id);
    const activeFiles = pruneAndPersistFiles24h();
    appendAdminAudit(
      actor,
      'Deleted 24-Hour Retained User File',
      target ? `Deleted "${target.fileName}" (${target.userFullName})` : `Deleted file ${req.params.id}`,
      'warning'
    );
    res.json({ ok: true, files24h: activeFiles, auditLog: adminAuditLog });
  });

  app.put('/api/admin/config', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const body = req.body || {};

    if (body.licensing && typeof body.licensing === 'object') {
      adminSystemConfig.licensing = {
        enforcePersonalLimits: Boolean(body.licensing.enforcePersonalLimits),
        personalMaxPagesPerExport: Math.max(1, Math.min(2000, Number(body.licensing.personalMaxPagesPerExport) || 50)),
        personalMaxFileSizeMb: Math.max(1, Math.min(500, Number(body.licensing.personalMaxFileSizeMb) || 20)),
        allowPersonalHardwareEmbossing: Boolean(body.licensing.allowPersonalHardwareEmbossing),
        allowPersonalProofreadPdf: Boolean(body.licensing.allowPersonalProofreadPdf),
        allowPersonalPefExport: Boolean(body.licensing.allowPersonalPefExport),
        personalExportFooterNotice: String(
          body.licensing.personalExportFooterNotice ?? adminSystemConfig.licensing.personalExportFooterNotice
        ).slice(0, 240),
        licenseSupportContact: String(
          body.licensing.licenseSupportContact ?? adminSystemConfig.licensing.licenseSupportContact
        ).slice(0, 120),
      };
    }

    if (body.brailleDefaults && typeof body.brailleDefaults === 'object') {
      const editorMode = body.brailleDefaults.defaultEditorMode === 'print' ? 'print' : 'braille';
      const displayMode =
        body.brailleDefaults.defaultDisplayMode === 'ascii' ||
        body.brailleDefaults.defaultDisplayMode === 'unicode-print'
          ? body.brailleDefaults.defaultDisplayMode
          : 'dots';
      adminSystemConfig.brailleDefaults = {
        defaultTableId: String(body.brailleDefaults.defaultTableId || 'ur-pk-g2').slice(0, 80),
        defaultEditorMode: editorMode,
        defaultDisplayMode: displayMode,
        allowUserTableCustomisation: Boolean(body.brailleDefaults.allowUserTableCustomisation),
        allowExportUnknownCharAssignment: Boolean(body.brailleDefaults.allowExportUnknownCharAssignment),
      };
    }

    if (body.hardwareDefaults && typeof body.hardwareDefaults === 'object') {
      const preset = ['11.5x12', '11x11.5', 'A4', 'Letter'].includes(body.hardwareDefaults.defaultPaperPreset)
        ? body.hardwareDefaults.defaultPaperPreset
        : '11.5x12';
      adminSystemConfig.hardwareDefaults = {
        defaultEmbosserId: String(body.hardwareDefaults.defaultEmbosserId || 'index-fanfold-v5').slice(0, 100),
        defaultPaperPreset: preset,
        defaultLinesPerPage: Math.max(10, Math.min(45, Number(body.hardwareDefaults.defaultLinesPerPage) || 28)),
        defaultCharsPerLine: Math.max(15, Math.min(60, Number(body.hardwareDefaults.defaultCharsPerLine) || 34)),
        defaultTopMargin: Math.max(0, Math.min(10, Number(body.hardwareDefaults.defaultTopMargin) ?? 1)),
        defaultLeftBindingMargin: Math.max(0, Math.min(15, Number(body.hardwareDefaults.defaultLeftBindingMargin) ?? 7)),
        enableWebUsbEmbossing: Boolean(body.hardwareDefaults.enableWebUsbEmbossing),
        enableWebSerialEmbossing: Boolean(body.hardwareDefaults.enableWebSerialEmbossing),
        enableNetwork9100Embossing: Boolean(body.hardwareDefaults.enableNetwork9100Embossing),
      };
    }

    if (body.audioAndBroadcast && typeof body.audioAndBroadcast === 'object') {
      const tone = ['info', 'emerald', 'amber'].includes(body.audioAndBroadcast.broadcastBannerTone)
        ? body.audioAndBroadcast.broadcastBannerTone
        : 'emerald';
      adminSystemConfig.audioAndBroadcast = {
        welcomeAnnouncementDefaultOn: Boolean(body.audioAndBroadcast.welcomeAnnouncementDefaultOn),
        exitFarewellAnnouncementEnabled: Boolean(body.audioAndBroadcast.exitFarewellAnnouncementEnabled),
        broadcastBannerEnabled: Boolean(body.audioAndBroadcast.broadcastBannerEnabled),
        broadcastBannerTitle: String(body.audioAndBroadcast.broadcastBannerTitle || 'SBraille Official Notice').slice(
          0,
          120
        ),
        broadcastBannerMessage: String(body.audioAndBroadcast.broadcastBannerMessage || '').slice(0, 600),
        broadcastBannerTone: tone,
      };
    }

    if (body.securityPolicy && typeof body.securityPolicy === 'object') {
      adminSystemConfig.securityPolicy = {
        sessionTimeoutMinutes: Math.max(
          15,
          Math.min(1440, Number(body.securityPolicy.sessionTimeoutMinutes) || 240)
        ),
        maxFailedAttemptsBeforeLockout: Math.max(
          3,
          Math.min(20, Number(body.securityPolicy.maxFailedAttemptsBeforeLockout) || 5)
        ),
        lockoutDurationMinutes: Math.max(
          1,
          Math.min(120, Number(body.securityPolicy.lockoutDurationMinutes) || 10)
        ),
      };
    }

    persistAdminConfigToTmp();
    appendAdminAudit(
      actor,
      'Updated System Configuration',
      'Saved global SBraille licensing, Braille table, hardware embosser, broadcast banner, and security policies.',
      'success'
    );

    res.json({
      ok: true,
      config: sanitizeAdminConfigForClient(adminSystemConfig),
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/rules', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const tableId = typeof req.body?.tableId === 'string' ? req.body.tableId.trim() : '';
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const dotsInput = typeof req.body?.dotsInput === 'string' ? req.body.dotsInput.trim() : '';
    const ascii = typeof req.body?.ascii === 'string' ? req.body.ascii : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

    if (!tableId || !text || !dotsInput || !ascii) {
      res.status(400).json({ error: 'Table ID, source text, Braille dot numbers, and ASCII mapping are required.' });
      return;
    }

    const existingIdx = adminSystemConfig.globalCustomRules.findIndex(
      (r) => r.tableId === tableId && r.text === text
    );
    const rule: GlobalCustomBrailleRule = {
      id: existingIdx >= 0 ? adminSystemConfig.globalCustomRules[existingIdx].id : `grule-${Date.now()}`,
      tableId,
      text,
      dotsInput,
      ascii,
      note,
      createdAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      adminSystemConfig.globalCustomRules[existingIdx] = rule;
    } else {
      adminSystemConfig.globalCustomRules.unshift(rule);
    }

    persistAdminConfigToTmp();
    appendAdminAudit(
      actor,
      'Published Global Braille Contraction Rule',
      `Table "${tableId}": "${text}" -> dots [${dotsInput}]`,
      'success'
    );

    res.json({
      ok: true,
      rule,
      globalCustomRules: adminSystemConfig.globalCustomRules,
      auditLog: adminAuditLog,
    });
  });

  app.delete('/api/admin/rules/:id', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const ruleId = req.params.id;
    const target = adminSystemConfig.globalCustomRules.find((r) => r.id === ruleId);
    adminSystemConfig.globalCustomRules = adminSystemConfig.globalCustomRules.filter((r) => r.id !== ruleId);

    persistAdminConfigToTmp();
    appendAdminAudit(
      actor,
      'Removed Global Braille Contraction Rule',
      target ? `Removed rule "${target.text}" (${target.tableId})` : `Removed rule ID ${ruleId}`,
      'warning'
    );

    res.json({
      ok: true,
      globalCustomRules: adminSystemConfig.globalCustomRules,
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/licenses', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const organization = typeof req.body?.organization === 'string' ? req.body.organization.trim() : '';
    const rawPlan = typeof req.body?.plan === 'string' ? req.body.plan : 'School / Institute';
    const allowedPlans: InstitutionalLicensePlan[] = [
      'School / Institute',
      'University / College',
      'Bank / Enterprise',
      'Braille Press',
    ];
    const plan: InstitutionalLicensePlan = allowedPlans.includes(rawPlan as InstitutionalLicensePlan)
      ? (rawPlan as InstitutionalLicensePlan)
      : 'School / Institute';
    const maxSeats = Math.max(1, Math.min(10000, Number(req.body?.maxSeats) || 25));
    const expiresAt =
      typeof req.body?.expiresAt === 'string' && req.body.expiresAt.trim()
        ? req.body.expiresAt.trim()
        : '2028-12-31';

    if (!organization) {
      res.status(400).json({ error: 'Organization or institution name is required.' });
      return;
    }

    const customCode =
      typeof req.body?.code === 'string'
        ? req.body.code.trim().replace(/\s+/g, '-').slice(0, 48)
        : '';
    if (customCode && isAccessCodeTaken(customCode)) {
      res.status(409).json({
        error: `The License Code "${customCode}" is already assigned to another license or user. Please enter a unique code or click Generate Easy Code.`,
      });
      return;
    }

    const code = customCode || generateEasyAccessCode(organization);

    const record: InstitutionalLicenseRecord = {
      id: `lic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code,
      organization,
      plan,
      maxSeats,
      expiresAt,
      active: true,
      createdAt: new Date().toISOString(),
    };

    adminSystemConfig.licenses.unshift(record);
    persistAdminConfigToTmp();
    appendAdminAudit(
      actor,
      'Issued Institutional Pro License Key',
      `Issued key ${code} for "${organization}" (${plan}, ${maxSeats} seats, expires ${expiresAt}).`,
      'success'
    );

    res.json({
      ok: true,
      license: record,
      licenses: adminSystemConfig.licenses,
      auditLog: adminAuditLog,
    });
  });

  app.patch('/api/admin/licenses/:id', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const lic = adminSystemConfig.licenses.find((l) => l.id === req.params.id);
    if (!lic) {
      res.status(404).json({ error: 'License record not found.' });
      return;
    }
    const prevCode = lic.code;
    if (typeof req.body?.code === 'string') {
      const candidate = req.body.code.trim().replace(/\s+/g, '-').slice(0, 48);
      if (candidate) {
        if (isAccessCodeTaken(candidate, undefined, lic.id)) {
          res.status(409).json({
            error: `The License Code "${candidate}" is already in use by another license or user. Please enter a unique code.`,
          });
          return;
        }
        lic.code = candidate;
      }
    }
    if (typeof req.body?.organization === 'string' && req.body.organization.trim()) {
      lic.organization = req.body.organization.trim().slice(0, 120);
    }
    if (typeof req.body?.expiresAt === 'string' && req.body.expiresAt.trim()) {
      lic.expiresAt = req.body.expiresAt.trim().slice(0, 32);
    }
    if (typeof req.body?.maxSeats === 'number' && Number.isFinite(req.body.maxSeats)) {
      lic.maxSeats = Math.max(1, Math.min(10000, Math.round(req.body.maxSeats)));
    }
    if (typeof req.body?.active === 'boolean') {
      lic.active = req.body.active;
    }
    persistAdminConfigToTmp();
    appendAdminAudit(
      actor,
      prevCode !== lic.code
        ? 'Customised Institutional License Code'
        : lic.active
        ? 'Updated / Reactivated Institutional License'
        : 'Suspended Institutional License',
      `${lic.code}${prevCode !== lic.code ? ` (was ${prevCode})` : ''} for ${lic.organization} (${lic.maxSeats} seats, expires ${lic.expiresAt}) is ${lic.active ? 'Active' : 'Suspended'}.`,
      lic.active ? 'success' : 'warning'
    );
    res.json({
      ok: true,
      license: lic,
      licenses: adminSystemConfig.licenses,
      auditLog: adminAuditLog,
    });
  });

  app.delete('/api/admin/licenses/:id', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const target = adminSystemConfig.licenses.find((l) => l.id === req.params.id);
    adminSystemConfig.licenses = adminSystemConfig.licenses.filter((l) => l.id !== req.params.id);
    persistAdminConfigToTmp();
    appendAdminAudit(
      actor,
      'Revoked & Deleted Institutional License',
      target ? `Deleted key ${target.code} (${target.organization})` : `Deleted license ${req.params.id}`,
      'warning'
    );
    res.json({
      ok: true,
      licenses: adminSystemConfig.licenses,
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/publish-release', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const version =
      typeof req.body?.version === 'string' && req.body.version.trim()
        ? req.body.version.trim().slice(0, 32)
        : adminSystemConfig.releaseInfo.version;
    const releaseNotes =
      typeof req.body?.releaseNotes === 'string' && req.body.releaseNotes.trim()
        ? req.body.releaseNotes.trim().slice(0, 1000)
        : adminSystemConfig.releaseInfo.releaseNotes;

    const nowIso = new Date().toISOString();
    const buildId = `${version}-${nowIso.replace(/[^0-9]/g, '').slice(0, 14)}`;

    adminSystemConfig.releaseInfo = {
      version,
      buildId,
      updatedAt: nowIso,
      releaseNotes,
    };

    persistAdminConfigToTmp();
    try {
      fs.writeFileSync(PUBLIC_VERSION_JSON_FILE, JSON.stringify(adminSystemConfig.releaseInfo, null, 2), 'utf8');
    } catch {
      // Ignore if public/version.json is read-only in production container
    }

    appendAdminAudit(
      actor,
      'Published New Offline Release (PKT)',
      `Published build ${buildId} at ${nowIso}. Connected clients checking for updates will receive the new PKT timestamp and release notes.`,
      'success'
    );

    res.json({
      ok: true,
      releaseInfo: adminSystemConfig.releaseInfo,
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/clear-audio-cache', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    voiceCache.clear();
    farewellVoiceCache.clear();
    tourVoiceCache.clear();
    appendAdminAudit(
      actor,
      'Purged In-Memory TTS Audio Cache',
      'Cleared in-memory Welcome, Farewell, and Tour narration caches. Next playback will reload from disk or regenerate.',
      'warning'
    );
    res.json({
      ok: true,
      telemetry: computeTelemetrySummary(),
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newUsername = typeof req.body?.newUsername === 'string' ? req.body.newUsername.trim() : actor;
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Both current password and new password are required.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New administrator password must be at least 8 characters long.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    let currentValid = false;
    if (claimedAdminCredential) {
      currentValid = verifyScryptPassword(
        currentPassword,
        claimedAdminCredential.salt,
        claimedAdminCredential.hashHex
      );
    }
    if (!currentValid && envCreds.configured) {
      currentValid = timingSafeStringMatch(currentPassword, envCreds.password);
    }

    if (!currentValid) {
      appendAdminAudit(
        actor,
        'Failed Admin Password Change',
        'Current password verification failed during password rotation attempt.',
        'error'
      );
      res.status(401).json({ error: 'Current administrator password is incorrect.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = scryptHashPassword(newPassword, salt);
    claimedAdminCredential = {
      username: newUsername || actor,
      salt,
      hashHex,
      claimedAt: new Date().toISOString(),
    };
    adminSessionEpoch++;
    const freshSession = createAdminSessionToken(claimedAdminCredential.username);

    appendAdminAudit(
      claimedAdminCredential.username,
      'Rotated Admin Password & Revoked Old Sessions',
      'Updated active scrypt password hash and rotated session epoch.',
      'success'
    );

    res.json({
      ok: true,
      username: claimedAdminCredential.username,
      token: freshSession.token,
      expiresAt: freshSession.expiresAt,
      auditLog: adminAuditLog,
    });
  });

  app.post('/api/admin/revoke-sessions', requireAdminAuth, (req, res) => {
    const actor = (req as express.Request & { adminUsername?: string }).adminUsername || 'admin';
    adminSessionEpoch++;
    const freshSession = createAdminSessionToken(actor);
    appendAdminAudit(
      actor,
      'Revoked All Other Admin Sessions',
      `Incremented session epoch to ${adminSessionEpoch}; all previously issued Bearer tokens were invalidated.`,
      'warning'
    );
    res.json({
      ok: true,
      token: freshSession.token,
      expiresAt: freshSession.expiresAt,
      auditLog: adminAuditLog,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    // Vite 8 in middlewareMode with hmr:false & ws:false still injects /@vite/client,
    // which attempts to open a WebSocket to port 24678 and throws "Cannot read properties
    // of undefined (reading 'send')" when the socket fails. Serve a clean zero-WebSocket
    // ESM shim with full CSS updateStyle/removeStyle and no-op HMR context support.
    const NOOP_VITE_CLIENT_ESM = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (typeof document === 'undefined' || linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    if (style.parentNode) style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || !queryToInject) return url;
  return url + (url.includes('?') ? '&' : '?') + queryToInject;
}
export class ErrorOverlay extends HTMLElement {}
`.trim();

    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(NOOP_VITE_CLIENT_ESM);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SBraille v1.0 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SBraille server:', err);
  process.exit(1);
});
