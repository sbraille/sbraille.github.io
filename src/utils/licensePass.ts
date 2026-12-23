import type { RegisteredSBrailleUser } from '../types/adminConfig';

export const LICENSE_PASS_STORAGE_KEY = 'sbraille_v1_license_pass';
export const LICENSE_PUBKEY_STORAGE_KEY = 'sbraille_v1_license_pubkey';
export const LICENSE_CLOCK_ANCHOR_KEY = 'sbraille_v1_clock_anchor';

/** Strictly 24 hours in milliseconds — zero grace period. */
export const STRICT_PRO_OFFLINE_MAX_MS = 24 * 60 * 60 * 1000;
const CLOCK_SKEW_TOLERANCE_MS = 60 * 1000;

export interface SignedLicensePassPayload {
  v: 1;
  uid: string;
  email: string;
  profileId: string;
  isPro: boolean;
  isMaster: boolean;
  maxPages: number;
  issuedAt: number;
  expiresAt: number;
  serverTime: number;
}

export type LicenseVerificationReason =
  | 'ok'
  | 'no-user'
  | 'offline-token'
  | 'missing-pass'
  | 'invalid-format'
  | 'invalid-signature'
  | 'user-mismatch'
  | 'expired-24h'
  | 'clock-tampered'
  | 'free-plan';

export interface LicenseVerificationResult {
  valid: boolean;
  isProActive: boolean;
  isMasterVerified: boolean;
  reason: LicenseVerificationReason;
  expiresAt: number | null;
  remainingMs: number;
  payload: SignedLicensePassPayload | null;
}

interface ClockAnchorState {
  maxSeenAt: number;
  lastServerAt: number;
}

const PINNED_PUBLIC_KEY_B64 =
  typeof import.meta !== 'undefined' &&
  typeof import.meta.env?.VITE_SBRAILLE_LICENSE_PUBLIC_KEY === 'string'
    ? import.meta.env.VITE_SBRAILLE_LICENSE_PUBLIC_KEY.trim()
    : '';

function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return base64ToUint8Array(padded + '='.repeat(padLen));
}

function decodeBase64UrlJson<T>(b64url: string): T | null {
  try {
    const bytes = base64UrlToUint8Array(b64url);
    const text = new TextDecoder().decode(bytes);
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function readClockAnchor(): ClockAnchorState {
  try {
    const raw = localStorage.getItem(LICENSE_CLOCK_ANCHOR_KEY);
    if (!raw) return { maxSeenAt: 0, lastServerAt: 0 };
    const parsed = JSON.parse(raw) as Partial<ClockAnchorState>;
    return {
      maxSeenAt:
        typeof parsed.maxSeenAt === 'number' && Number.isFinite(parsed.maxSeenAt)
          ? parsed.maxSeenAt
          : 0,
      lastServerAt:
        typeof parsed.lastServerAt === 'number' && Number.isFinite(parsed.lastServerAt)
          ? parsed.lastServerAt
          : 0,
    };
  } catch {
    return { maxSeenAt: 0, lastServerAt: 0 };
  }
}

function writeClockAnchor(next: ClockAnchorState): void {
  try {
    localStorage.setItem(LICENSE_CLOCK_ANCHOR_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function advanceMonotonicClock(nowMs: number = Date.now(), serverMs = 0): void {
  const cur = readClockAnchor();
  const nextMax = Math.max(cur.maxSeenAt, nowMs, serverMs);
  const nextServer = Math.max(cur.lastServerAt, serverMs);
  if (nextMax > cur.maxSeenAt || nextServer > cur.lastServerAt) {
    writeClockAnchor({ maxSeenAt: nextMax, lastServerAt: nextServer });
  }
}

export function storeSignedLicensePass(
  licensePass: string | undefined | null,
  licensePublicKeySpkiB64?: string | null,
  serverTimeMs?: number
): void {
  if (typeof window === 'undefined') return;
  if (!licensePass || typeof licensePass !== 'string') return;
  try {
    localStorage.setItem(LICENSE_PASS_STORAGE_KEY, licensePass.trim());
    if (!PINNED_PUBLIC_KEY_B64 && licensePublicKeySpkiB64 && typeof licensePublicKeySpkiB64 === 'string') {
      localStorage.setItem(LICENSE_PUBKEY_STORAGE_KEY, licensePublicKeySpkiB64.trim());
    }
    const now = Date.now();
    const srv = typeof serverTimeMs === 'number' && Number.isFinite(serverTimeMs) ? serverTimeMs : 0;
    const prev = readClockAnchor();
    writeClockAnchor({
      maxSeenAt: Math.max(prev.maxSeenAt, now, srv),
      lastServerAt: Math.max(prev.lastServerAt, srv),
    });
  } catch {
    // Ignore storage errors
  }
}

export function clearSignedLicensePass(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(LICENSE_PASS_STORAGE_KEY);
    if (!PINNED_PUBLIC_KEY_B64) {
      localStorage.removeItem(LICENSE_PUBKEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function getStoredPassAndPublicKey(): { pass: string | null; publicKeyB64: string | null } {
  try {
    const pass = localStorage.getItem(LICENSE_PASS_STORAGE_KEY);
    const publicKeyB64 = PINNED_PUBLIC_KEY_B64 || localStorage.getItem(LICENSE_PUBKEY_STORAGE_KEY);
    return {
      pass: pass && pass.trim() ? pass.trim() : null,
      publicKeyB64: publicKeyB64 && publicKeyB64.trim() ? publicKeyB64.trim() : null,
    };
  } catch {
    return { pass: null, publicKeyB64: null };
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

async function verifyEcdsaP256Signature(
  payloadB64Url: string,
  sigB64Url: string,
  spkiB64: string
): Promise<boolean> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return false;
    const keyBytes = base64ToUint8Array(spkiB64);
    const sigBytes = base64UrlToUint8Array(sigB64Url);
    if (sigBytes.byteLength !== 64) return false;
    const dataBytes = new TextEncoder().encode(payloadB64Url);
    const cryptoKey = await crypto.subtle.importKey(
      'spki',
      toArrayBuffer(keyBytes),
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
    return await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      cryptoKey,
      toArrayBuffer(sigBytes),
      toArrayBuffer(dataBytes)
    );
  } catch {
    return false;
  }
}

/**
 * Verifies the server-signed 24-hour SBraille license pass with zero grace period
 * and backward clock-tampering detection.
 */
export async function verifySignedLicensePassForUser(
  user: RegisteredSBrailleUser | null,
  token: string | null,
  nowMs: number = Date.now()
): Promise<LicenseVerificationResult> {
  if (!user || !token) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'no-user',
      expiresAt: null,
      remainingMs: 0,
      payload: null,
    };
  }

  if (token.startsWith('utok_offline_')) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'offline-token',
      expiresAt: null,
      remainingMs: 0,
      payload: null,
    };
  }

  const { pass, publicKeyB64 } = getStoredPassAndPublicKey();
  if (!pass || !publicKeyB64) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'missing-pass',
      expiresAt: null,
      remainingMs: 0,
      payload: null,
    };
  }

  const parts = pass.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'invalid-format',
      expiresAt: null,
      remainingMs: 0,
      payload: null,
    };
  }

  const [payloadB64Url, sigB64Url] = parts;
  const sigOk = await verifyEcdsaP256Signature(payloadB64Url, sigB64Url, publicKeyB64);
  if (!sigOk) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'invalid-signature',
      expiresAt: null,
      remainingMs: 0,
      payload: null,
    };
  }

  const payload = decodeBase64UrlJson<SignedLicensePassPayload>(payloadB64Url);
  if (
    !payload ||
    payload.v !== 1 ||
    typeof payload.uid !== 'string' ||
    typeof payload.issuedAt !== 'number' ||
    typeof payload.expiresAt !== 'number' ||
    typeof payload.serverTime !== 'number'
  ) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'invalid-format',
      expiresAt: null,
      remainingMs: 0,
      payload: null,
    };
  }

  if (payload.uid !== user.id) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'user-mismatch',
      expiresAt: null,
      remainingMs: 0,
      payload,
    };
  }

  // Strictly enforce at most 24 hours from issuedAt — zero grace period.
  const effectiveExpiresAt = Math.min(payload.expiresAt, payload.issuedAt + STRICT_PRO_OFFLINE_MAX_MS);

  // Detect backward clock tampering against issuedAt, serverTime, and highest seen local time.
  const anchor = readClockAnchor();
  if (
    nowMs < payload.issuedAt - CLOCK_SKEW_TOLERANCE_MS ||
    nowMs < payload.serverTime - CLOCK_SKEW_TOLERANCE_MS ||
    (anchor.maxSeenAt > 0 && nowMs < anchor.maxSeenAt - CLOCK_SKEW_TOLERANCE_MS) ||
    (anchor.lastServerAt > 0 && nowMs < anchor.lastServerAt - CLOCK_SKEW_TOLERANCE_MS)
  ) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'clock-tampered',
      expiresAt: effectiveExpiresAt,
      remainingMs: 0,
      payload,
    };
  }

  advanceMonotonicClock(nowMs, payload.serverTime);

  const remainingMs = Math.max(0, effectiveExpiresAt - nowMs);
  if (nowMs >= effectiveExpiresAt) {
    return {
      valid: false,
      isProActive: false,
      isMasterVerified: false,
      reason: 'expired-24h',
      expiresAt: effectiveExpiresAt,
      remainingMs: 0,
      payload,
    };
  }

  if (!payload.isPro) {
    return {
      valid: true,
      isProActive: false,
      isMasterVerified: false,
      reason: 'free-plan',
      expiresAt: effectiveExpiresAt,
      remainingMs,
      payload,
    };
  }

  return {
    valid: true,
    isProActive: true,
    isMasterVerified: payload.isMaster === true,
    reason: 'ok',
    expiresAt: effectiveExpiresAt,
    remainingMs,
    payload,
  };
}
