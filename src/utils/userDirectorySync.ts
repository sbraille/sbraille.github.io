import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_USER_PROFILE_TEMPLATES,
  type AccessDurationUnit,
  type RegisteredSBrailleUser,
  type UserProfilePresetId,
} from '../types/adminConfig';

export const ADMIN_BOOTSTRAPPED_EMAILS = [
  'akabbraillepress@gmail.com',
  'rjssz@live.com',
] as const;

export const USER_DIRECTORY_COLLECTION = 'user_directory';
export const LICENSE_GRANTS_COLLECTION = 'license_grants';
export const LEGACY_USERS_COLLECTION = 'users';
export const ADMINS_COLLECTION = 'admins';

export interface CloudSignupProfileFields {
  fullName?: string;
  username?: string;
  countryCode?: string;
  whatsappNumber?: string;
  fullWhatsapp?: string;
  gender?: string;
  dateOfBirth?: string;
  city?: string;
  country?: string;
  cityCountry?: string;
  accountType?: string;
  organizationName?: string;
}

export interface CloudLicenseGrantRecord {
  id: string;
  email: string;
  fullName: string;
  profileId: UserProfilePresetId;
  status: 'active' | 'pending-approval' | 'banned' | 'expired';
  durationValue: number;
  durationUnit: AccessDurationUnit;
  accessExpiresAt: string;
  accessCode: string;
  maxBrailleDisplayCells: number;
  maxPagesPerDocument: number;
  grantedBy: string;
  adminNotes: string;
  createdAtIso: string;
  updatedAtIso: string;
}

function safeStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function timestampToIso(value: unknown, fallback = ''): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    try {
      return (value as Timestamp).toDate().toISOString();
    } catch {
      return fallback;
    }
  }
  if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 40);
  return fallback;
}

function normalizeEmail(email: string | null | undefined): string {
  return safeStr(email, 140).toLowerCase();
}

function safeDocIdFromRaw(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  return `${prefix}_${cleaned || 'entry'}`.slice(0, 120);
}

/**
 * Pure-JS deterministic 64-bit hex hash so document IDs are always valid Firestore IDs
 * matching ^[a-zA-Z0-9_\-]+$ and never expose raw email punctuation in paths.
 */
function deterministicHexHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export function emailToGrantId(email: string): string {
  const clean = normalizeEmail(email);
  const slug = clean.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 24) || 'user';
  return `grant_${slug}_${deterministicHexHash(clean)}`;
}

export function emailToPreapprovedDirId(email: string): string {
  const clean = normalizeEmail(email);
  const slug = clean.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 24) || 'user';
  return `pre_${slug}_${deterministicHexHash(clean)}`;
}

export function isBootstrappedAdminEmail(email: string | null | undefined): boolean {
  const clean = normalizeEmail(email);
  return (ADMIN_BOOTSTRAPPED_EMAILS as readonly string[]).includes(clean);
}

export async function isVerifiedAdminFirebaseUser(user: User | null | undefined): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isBootstrappedAdminEmail(user.email)) return true;
  const uid = safeDocIdFromRaw(user.uid, '').replace(/^_/, '');
  if (!uid) return false;
  const path = `${ADMINS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
    return snap.exists();
  } catch (err) {
    console.warn('[SBraille Cloud] Could not check admin allowlist:', path, err);
    return false;
  }
}

export function getProviderFriendlyLabel(user: User): string {
  const pid = user.providerData?.[0]?.providerId || '';
  if (pid === 'google.com') return 'Google';
  if (pid === 'password') return 'Email & Password';
  return 'Email Link';
}

/**
 * Ensures every verified user permanently exists inside BOTH `/users/{uid}` and `/user_directory/{uid}`.
 * Regular users can only create with free defaults and update their own profile contact fields.
 */
export async function syncVerifiedUserToCloudDirectory(
  user: User,
  options?: {
    signupProfile?: CloudSignupProfileFields | null;
    platformLabel?: string;
    providerLabel?: string;
  }
): Promise<CloudLicenseGrantRecord | null> {
  if (!user || !user.emailVerified || !user.uid) return null;
  const email = normalizeEmail(user.email);
  if (!email || email.length < 3) return null;

  const uid = user.uid.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!uid) return null;

  const profile = options?.signupProfile || null;
  const displayName = safeStr(profile?.fullName || user.displayName || email.split('@')[0] || 'SBraille User', 120);
  const nowIso = new Date().toISOString().slice(0, 40);
  const providerLabel = safeStr(options?.providerLabel || getProviderFriendlyLabel(user), 64);
  const platformLabel = safeStr(options?.platformLabel || 'SBraille Web', 80);

  // 1) Legacy /users/{uid} cloud profile (non-blocking)
  const legacyPath = `${LEGACY_USERS_COLLECTION}/${uid}`;
  try {
    const legacyRef = doc(db, LEGACY_USERS_COLLECTION, uid);
    const legacySnap = await getDoc(legacyRef);
    if (!legacySnap.exists()) {
      await setDoc(legacyRef, {
        ownerId: uid,
        displayName: displayName || 'SBraille User',
        lastActiveDocId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreErrorSafe(err, OperationType.WRITE, legacyPath);
  }

  // 2) Permanent /user_directory/{uid} entry
  const dirPath = `${USER_DIRECTORY_COLLECTION}/${uid}`;
  try {
    const dirRef = doc(db, USER_DIRECTORY_COLLECTION, uid);
    const dirSnap = await getDoc(dirRef);

    const countryCode = safeStr(profile?.countryCode || '+92', 12);
    const whatsappNumber = safeStr((profile?.whatsappNumber || '').replace(/[^\d+]/g, ''), 24);
    const fullWhatsapp = safeStr(
      profile?.fullWhatsapp ||
        (whatsappNumber.length >= 6
          ? whatsappNumber.startsWith('+')
            ? whatsappNumber
            : `${countryCode.replace(/[^\d+]/g, '')}${whatsappNumber.replace(/^0+/, '')}`
          : ''),
      36
    );
    const city = safeStr(profile?.city, 80);
    const country = safeStr(profile?.country, 80);
    const cityCountry = safeStr(profile?.cityCountry || [city, country].filter(Boolean).join(', '), 140);
    const username = safeStr((profile?.username || '').toLowerCase().replace(/[^a-z0-9_.-]/g, ''), 64);
    const gender = safeStr(profile?.gender, 24);
    const dateOfBirth = safeStr(profile?.dateOfBirth, 16);
    const accountType = safeStr(profile?.accountType || 'Individual / Personal', 80);
    const organizationName = safeStr(profile?.organizationName, 140);

    if (!dirSnap.exists()) {
      await setDoc(dirRef, {
        ownerId: uid,
        email,
        fullName: displayName,
        username,
        countryCode,
        whatsappNumber,
        fullWhatsapp,
        gender,
        dateOfBirth,
        city,
        country,
        cityCountry,
        accountType,
        organizationName,
        providerLabel,
        profileId: 'personal-trial',
        status: 'active',
        proUpgradeStatus: 'none',
        proUpgradeMessage: '',
        durationValue: 1,
        durationUnit: 'unlimited',
        accessExpiresAt: '',
        accessCode: '',
        banReason: '',
        adminNotes: `Registered via ${providerLabel} on ${platformLabel}.`.slice(0, 500),
        lastPlatform: platformLabel,
        maxBrailleDisplayCells: 32,
        maxPagesPerDocument: 10,
        sessionCount: 1,
        lastActiveAt: nowIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = dirSnap.data() || {};
      const nextSessionCount = safeNum(Number(existing.sessionCount || 0) + 1, 1, 1000000, 1);
      await updateDoc(dirRef, {
        fullName: safeStr(existing.fullName || displayName, 120),
        username: safeStr(existing.username || username, 64),
        countryCode: safeStr(existing.countryCode || countryCode, 12),
        whatsappNumber: safeStr(existing.whatsappNumber || whatsappNumber, 24),
        fullWhatsapp: safeStr(existing.fullWhatsapp || fullWhatsapp, 36),
        gender: safeStr(existing.gender || gender, 24),
        dateOfBirth: safeStr(existing.dateOfBirth || dateOfBirth, 16),
        city: safeStr(existing.city || city, 80),
        country: safeStr(existing.country || country, 80),
        cityCountry: safeStr(existing.cityCountry || cityCountry, 140),
        accountType: safeStr(existing.accountType || accountType, 80),
        organizationName: safeStr(existing.organizationName || organizationName, 140),
        providerLabel: safeStr(providerLabel || existing.providerLabel, 64),
        lastPlatform: platformLabel,
        sessionCount: nextSessionCount,
        lastActiveAt: nowIso,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreErrorSafe(err, OperationType.WRITE, dirPath);
  }

  // 3) Check if Admin has permanently granted this email a Pro or custom license
  return fetchCloudLicenseGrantForEmail(email);
}

/**
 * Checks `/license_grants` for a grant matching the currently signed-in verified user's email.
 */
export async function fetchCloudLicenseGrantForEmail(
  email: string
): Promise<CloudLicenseGrantRecord | null> {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail) return null;
  const path = LICENSE_GRANTS_COLLECTION;
  try {
    const q = query(
      collection(db, LICENSE_GRANTS_COLLECTION),
      where('email', '==', cleanEmail),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return parseLicenseGrantDoc(d.id, d.data());
  } catch (err) {
    handleFirestoreErrorSafe(err, OperationType.LIST, path);
    return null;
  }
}

function parseLicenseGrantDoc(id: string, data: Record<string, unknown>): CloudLicenseGrantRecord {
  const validProfile = (['personal-trial', 'personal-free', 'full-access', 'custom'] as const).includes(
    data.profileId as UserProfilePresetId
  )
    ? (data.profileId as UserProfilePresetId)
    : 'personal-trial';
  const validStatus = (['active', 'pending-approval', 'banned', 'expired'] as const).includes(
    data.status as 'active' | 'pending-approval' | 'banned' | 'expired'
  )
    ? (data.status as 'active' | 'pending-approval' | 'banned' | 'expired')
    : 'active';
  const validUnit = (['minutes', 'hours', 'days', 'weeks', 'months', 'years', 'unlimited'] as const).includes(
    data.durationUnit as AccessDurationUnit
  )
    ? (data.durationUnit as AccessDurationUnit)
    : 'unlimited';

  return {
    id,
    email: normalizeEmail(String(data.email || '')),
    fullName: safeStr(data.fullName, 120),
    profileId: validProfile,
    status: validStatus,
    durationValue: safeNum(data.durationValue, 0, 9999, 1),
    durationUnit: validUnit,
    accessExpiresAt: safeStr(data.accessExpiresAt, 40),
    accessCode: safeStr(data.accessCode, 48),
    maxBrailleDisplayCells: safeNum(data.maxBrailleDisplayCells, 8, 160, validProfile === 'full-access' ? 80 : 32),
    maxPagesPerDocument: safeNum(data.maxPagesPerDocument, 1, 50000, validProfile === 'full-access' ? 5000 : 10),
    grantedBy: safeStr(data.grantedBy, 140),
    adminNotes: safeStr(data.adminNotes, 500),
    createdAtIso: timestampToIso(data.createdAt),
    updatedAtIso: timestampToIso(data.updatedAt),
  };
}

function directoryDocToRegisteredUser(
  docId: string,
  data: Record<string, unknown>,
  grant?: CloudLicenseGrantRecord
): RegisteredSBrailleUser {
  const profileId: UserProfilePresetId = grant?.profileId
    ? grant.profileId
    : (['personal-trial', 'personal-free', 'full-access', 'custom'] as const).includes(
        data.profileId as UserProfilePresetId
      )
    ? (data.profileId as UserProfilePresetId)
    : 'personal-trial';
  const status = grant?.status
    ? grant.status
    : (['active', 'pending-approval', 'banned', 'expired'] as const).includes(
        data.status as 'active' | 'pending-approval' | 'banned' | 'expired'
      )
    ? (data.status as 'active' | 'pending-approval' | 'banned' | 'expired')
    : 'active';
  const durationUnit: AccessDurationUnit = grant?.durationUnit
    ? grant.durationUnit
    : (['minutes', 'hours', 'days', 'weeks', 'months', 'years', 'unlimited'] as const).includes(
        data.durationUnit as AccessDurationUnit
      )
    ? (data.durationUnit as AccessDurationUnit)
    : 'unlimited';
  const durationValue = grant?.durationValue ?? safeNum(data.durationValue, 0, 9999, 1);
  const accessExpiresAt = grant?.accessExpiresAt ?? safeStr(data.accessExpiresAt, 40);
  const template = DEFAULT_USER_PROFILE_TEMPLATES[profileId] || DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];
  const email = normalizeEmail(String(data.email || grant?.email || ''));
  const createdAt = timestampToIso(data.createdAt, grant?.createdAtIso || new Date().toISOString());
  const lastActiveAt = safeStr(data.lastActiveAt, 40) || timestampToIso(data.updatedAt, createdAt);
  const fullName = safeStr(data.fullName || grant?.fullName || email.split('@')[0] || 'SBraille User', 120);
  const maxCells = grant?.maxBrailleDisplayCells ?? safeNum(data.maxBrailleDisplayCells, 8, 160, template.limits.maxBrailleDisplayCells ?? (profileId === 'full-access' ? 80 : 32));
  const maxPages = grant?.maxPagesPerDocument ?? safeNum(data.maxPagesPerDocument, 1, 50000, template.limits.maxPagesPerDocument ?? 10);
  const isRealUid = !docId.startsWith('pre_') && !docId.startsWith('grant_') && !docId.startsWith('legacy_');
  const rawProStatus = String(data.proUpgradeStatus || 'none');
  const normalizedProStatus: 'none' | 'pending' | 'approved' =
    profileId === 'full-access'
      ? 'approved'
      : rawProStatus === 'pending' || rawProStatus === 'approved'
      ? rawProStatus
      : 'none';

  return {
    id: isRealUid ? `usr-fb-${docId}` : docId,
    userToken: '',
    username: safeStr(data.username, 64) || email.split('@')[0] || '',
    emailVerified: isRealUid,
    fullName,
    countryCode: safeStr(data.countryCode || '+92', 12),
    whatsappNumber: safeStr(data.whatsappNumber, 24),
    fullWhatsapp: safeStr(data.fullWhatsapp, 36) || '—',
    email,
    gender: safeStr(data.gender, 24) || undefined,
    dateOfBirth: safeStr(data.dateOfBirth, 16) || undefined,
    city: safeStr(data.city, 80) || undefined,
    country: safeStr(data.country, 80) || undefined,
    cityCountry: safeStr(data.cityCountry, 140) || undefined,
    accountType: safeStr(data.accountType || 'Individual / Personal', 80),
    organizationName: safeStr(data.organizationName, 140) || undefined,
    messageForShahid: safeStr(data.proUpgradeMessage, 500) || undefined,
    requestType: profileId === 'full-access' ? 'ask-to-join' : 'try-before-buy',
    status,
    profileId,
    proUpgradeStatus: normalizedProStatus,
    proUpgradeMessage: safeStr(data.proUpgradeMessage, 500) || '',
    durationValue,
    durationUnit,
    accessGrantedAt: createdAt,
    accessExpiresAt: accessExpiresAt || null,
    bannedUntil: null,
    banReason: safeStr(data.banReason, 300),
    features: { ...template.features },
    limits: {
      ...template.limits,
      maxBrailleDisplayCells: maxCells,
      maxPagesPerDocument: maxPages,
    },
    createdAt,
    lastActiveAt,
    totalActiveSeconds: 0,
    sessionCount: safeNum(data.sessionCount, 0, 1000000, 1),
    exportsTodayCount: 0,
    embossPagesTodayCount: 0,
    lastQuotaDate: '',
    deviceInfo: {
      ipAddress: 'Cloud Sync',
      userAgent: safeStr(data.providerLabel || 'Firebase Cloud Account', 64),
      platformOs: safeStr(data.lastPlatform || 'Cloud Directory', 80),
      browserName: safeStr(data.providerLabel || 'Firebase', 40),
      screenResolution: '',
      language: '',
      timezone: 'PKT',
    },
    adminNotes: safeStr(grant?.adminNotes || data.adminNotes, 500),
    accessCode: safeStr(grant?.accessCode || data.accessCode, 48),
  };
}

export interface AdminCloudDirectorySnapshot {
  users: RegisteredSBrailleUser[];
  directoryCount: number;
  grantsCount: number;
  legacyOnlyCount: number;
}

/**
 * Loads ALL permanent users from Firestore (`user_directory`, `license_grants`, and legacy `users`).
 * Requires a verified Admin Firebase Auth user.
 */
export async function fetchAllCloudUsersForAdmin(
  adminUser: User
): Promise<AdminCloudDirectorySnapshot> {
  const isAdmin = await isVerifiedAdminFirebaseUser(adminUser);
  if (!isAdmin) {
    throw new Error('Please connect a verified Admin Google account (akabbraillepress@gmail.com or rjssz@live.com).');
  }

  const [dirSnap, grantsSnap, legacySnap] = await Promise.all([
    getDocs(query(collection(db, USER_DIRECTORY_COLLECTION), limit(500))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, USER_DIRECTORY_COLLECTION);
      throw err;
    }),
    getDocs(query(collection(db, LICENSE_GRANTS_COLLECTION), limit(500))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, LICENSE_GRANTS_COLLECTION);
      throw err;
    }),
    getDocs(query(collection(db, LEGACY_USERS_COLLECTION), limit(500))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, LEGACY_USERS_COLLECTION);
      throw err;
    }),
  ]);

  const grantsByEmail = new Map<string, CloudLicenseGrantRecord>();
  for (const d of grantsSnap.docs) {
    const parsed = parseLicenseGrantDoc(d.id, d.data());
    if (parsed.email) grantsByEmail.set(parsed.email, parsed);
  }

  const mergedByEmail = new Map<string, RegisteredSBrailleUser>();
  const seenUids = new Set<string>();

  for (const d of dirSnap.docs) {
    const data = d.data() || {};
    const email = normalizeEmail(String(data.email || ''));
    const grant = email ? grantsByEmail.get(email) : undefined;
    const mapped = directoryDocToRegisteredUser(d.id, data, grant);
    seenUids.add(d.id);
    if (email) {
      const existing = mergedByEmail.get(email);
      // Prefer a real Firebase UID document over a pre-approved placeholder
      if (!existing || (!d.id.startsWith('pre_') && existing.id.startsWith('pre_'))) {
        mergedByEmail.set(email, mapped);
      }
    } else {
      mergedByEmail.set(`__doc_${d.id}`, mapped);
    }
  }

  // Include grant-only emails that haven't signed in yet
  for (const [email, grant] of grantsByEmail.entries()) {
    if (!mergedByEmail.has(email)) {
      mergedByEmail.set(
        email,
        directoryDocToRegisteredUser(
          emailToPreapprovedDirId(email),
          {
            email,
            fullName: grant.fullName,
            providerLabel: 'Pre-Approved License',
            lastPlatform: 'Admin Panel',
            createdAt: grant.createdAtIso,
            lastActiveAt: grant.updatedAtIso,
          },
          grant
        )
      );
    }
  }

  // Include legacy /users/{uid} profiles that signed in before user_directory existed
  let legacyOnlyCount = 0;
  const legacyUsers: RegisteredSBrailleUser[] = [];
  for (const d of legacySnap.docs) {
    if (seenUids.has(d.id)) continue;
    legacyOnlyCount += 1;
    const data = d.data() || {};
    const displayName = safeStr(data.displayName || 'Previous Cloud User', 120);
    const createdAt = timestampToIso(data.createdAt, new Date().toISOString());
    const updatedAt = timestampToIso(data.updatedAt, createdAt);
    const tpl = DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];
    legacyUsers.push({
      id: `usr-legacy-${d.id}`,
      userToken: '',
      username: d.id.slice(0, 12),
      emailVerified: true,
      fullName: displayName,
      countryCode: '',
      whatsappNumber: '',
      fullWhatsapp: '—',
      email: `legacy-uid-${d.id.slice(0, 8)}@cloud.local`,
      accountType: 'Previous Cloud User (UID)',
      requestType: 'try-before-buy',
      status: 'active',
      profileId: 'personal-trial',
      proUpgradeStatus: 'none',
      proUpgradeMessage: '',
      durationValue: 1,
      durationUnit: 'unlimited',
      accessGrantedAt: createdAt,
      accessExpiresAt: null,
      bannedUntil: null,
      banReason: '',
      features: { ...tpl.features },
      limits: { ...tpl.limits },
      createdAt,
      lastActiveAt: updatedAt,
      totalActiveSeconds: 0,
      sessionCount: 1,
      exportsTodayCount: 0,
      embossPagesTodayCount: 0,
      lastQuotaDate: '',
      deviceInfo: {
        ipAddress: 'Legacy Cloud',
        userAgent: `UID: ${d.id}`,
        platformOs: 'Previous Cloud Profile',
        browserName: 'Firestore',
        screenResolution: '',
        language: '',
        timezone: 'PKT',
      },
      adminNotes:
        'Recovered from legacy /users collection. When this person signs in again, their email and full profile sync automatically.',
      accessCode: '',
    });
  }

  return {
    users: [...Array.from(mergedByEmail.values()), ...legacyUsers],
    directoryCount: dirSnap.size,
    grantsCount: grantsSnap.size,
    legacyOnlyCount,
  };
}

/**
 * Permanently writes an Admin-managed user record and its matching email-keyed License Grant to Firestore.
 */
export async function saveAdminUserToCloudDirectory(
  user: RegisteredSBrailleUser,
  adminEmail: string
): Promise<void> {
  const email = normalizeEmail(user.email);
  if (!email || email.endsWith('@cloud.local')) return;

  const grantId = emailToGrantId(email);
  const rawId = user.id.startsWith('usr-fb-') ? user.id.slice('usr-fb-'.length) : '';
  const dirDocId =
    rawId && /^[a-zA-Z0-9_-]{1,128}$/.test(rawId)
      ? rawId
      : emailToPreapprovedDirId(email);

  const profileId: UserProfilePresetId = (['personal-trial', 'personal-free', 'full-access', 'custom'] as const).includes(
    user.profileId
  )
    ? user.profileId
    : 'personal-trial';
  const status = (['active', 'pending-approval', 'banned', 'expired'] as const).includes(user.status)
    ? user.status
    : 'active';
  const durationUnit: AccessDurationUnit = (['minutes', 'hours', 'days', 'weeks', 'months', 'years', 'unlimited'] as const).includes(
    user.durationUnit
  )
    ? user.durationUnit
    : 'unlimited';
  const proUpgradeStatus =
    profileId === 'full-access'
      ? 'approved'
      : (['none', 'pending', 'approved', 'rejected'] as const).includes(
          user.proUpgradeStatus as 'none' | 'pending' | 'approved' | 'rejected'
        )
      ? (user.proUpgradeStatus as 'none' | 'pending' | 'approved' | 'rejected')
      : 'none';

  const maxCells = safeNum(user.limits?.maxBrailleDisplayCells, 8, 160, profileId === 'full-access' ? 80 : 32);
  const maxPages = safeNum(user.limits?.maxPagesPerDocument, 1, 50000, profileId === 'full-access' ? 5000 : 10);
  const grantedBy = normalizeEmail(adminEmail) || 'akabbraillepress@gmail.com';
  const accessExpiresAt = safeStr(user.accessExpiresAt || '', 40);
  const accessCode = safeStr(user.accessCode || '', 48);
  const adminNotes = safeStr(user.adminNotes || '', 500);
  const nowIso = new Date().toISOString().slice(0, 40);

  // 1) Write permanent email-keyed License Grant
  const grantPath = `${LICENSE_GRANTS_COLLECTION}/${grantId}`;
  try {
    const grantRef = doc(db, LICENSE_GRANTS_COLLECTION, grantId);
    const grantSnap = await getDoc(grantRef);
    const baseGrant = {
      email,
      fullName: safeStr(user.fullName, 120),
      profileId,
      status,
      durationValue: safeNum(user.durationValue, 0, 9999, 1),
      durationUnit,
      accessExpiresAt,
      accessCode,
      maxBrailleDisplayCells: maxCells,
      maxPagesPerDocument: maxPages,
      grantedBy,
      adminNotes,
      updatedAt: serverTimestamp(),
    };
    if (grantSnap.exists()) {
      await updateDoc(grantRef, baseGrant);
    } else {
      await setDoc(grantRef, { ...baseGrant, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, grantPath);
  }

  // 2) Write permanent User Directory record
  const dirPath = `${USER_DIRECTORY_COLLECTION}/${dirDocId}`;
  try {
    const dirRef = doc(db, USER_DIRECTORY_COLLECTION, dirDocId);
    const dirSnap = await getDoc(dirRef);
    const baseDir = {
      ownerId: dirDocId.startsWith('pre_') ? 'admin_pending' : dirDocId,
      email,
      fullName: safeStr(user.fullName, 120),
      username: safeStr(user.username || email.split('@')[0], 64),
      countryCode: safeStr(user.countryCode || '+92', 12),
      whatsappNumber: safeStr(user.whatsappNumber || '', 24),
      fullWhatsapp: safeStr(user.fullWhatsapp && user.fullWhatsapp !== '—' ? user.fullWhatsapp : '', 36),
      gender: safeStr(user.gender || '', 24),
      dateOfBirth: safeStr(user.dateOfBirth || '', 16),
      city: safeStr(user.city || '', 80),
      country: safeStr(user.country || '', 80),
      cityCountry: safeStr(user.cityCountry || '', 140),
      accountType: safeStr(user.accountType || 'Individual / Personal', 80),
      organizationName: safeStr(user.organizationName || '', 140),
      providerLabel: safeStr(user.deviceInfo?.userAgent || 'Admin Managed Account', 64),
      profileId,
      status,
      proUpgradeStatus,
      proUpgradeMessage: safeStr(user.proUpgradeMessage || '', 500),
      durationValue: safeNum(user.durationValue, 0, 9999, 1),
      durationUnit,
      accessExpiresAt,
      accessCode,
      banReason: safeStr(user.banReason || '', 300),
      adminNotes,
      lastPlatform: safeStr(user.deviceInfo?.platformOs || 'Admin Panel', 80),
      maxBrailleDisplayCells: maxCells,
      maxPagesPerDocument: maxPages,
      sessionCount: safeNum(user.sessionCount, 0, 1000000, 1),
      lastActiveAt: safeStr(user.lastActiveAt || nowIso, 40),
      updatedAt: serverTimestamp(),
    };
    if (dirSnap.exists()) {
      await updateDoc(dirRef, baseDir);
    } else {
      await setDoc(dirRef, { ...baseDir, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, dirPath);
  }
}

export async function deleteAdminUserFromCloudDirectory(
  user: RegisteredSBrailleUser
): Promise<void> {
  const email = normalizeEmail(user.email);
  const rawId = user.id.startsWith('usr-fb-') ? user.id.slice('usr-fb-'.length) : '';
  const targets: string[] = [];
  if (rawId && /^[a-zA-Z0-9_-]{1,128}$/.test(rawId)) targets.push(rawId);
  if (email && !email.endsWith('@cloud.local')) {
    targets.push(emailToPreapprovedDirId(email));
  }

  for (const id of targets) {
    const path = `${USER_DIRECTORY_COLLECTION}/${id}`;
    try {
      await deleteDoc(doc(db, USER_DIRECTORY_COLLECTION, id));
    } catch (err) {
      handleFirestoreErrorSafe(err, OperationType.DELETE, path);
    }
  }

  if (email && !email.endsWith('@cloud.local')) {
    const grantId = emailToGrantId(email);
    try {
      await deleteDoc(doc(db, LICENSE_GRANTS_COLLECTION, grantId));
    } catch (err) {
      handleFirestoreErrorSafe(err, OperationType.DELETE, `${LICENSE_GRANTS_COLLECTION}/${grantId}`);
    }
  }
}

/**
 * Bulk-imports email addresses copied from Firebase Authentication Console directly into
 * permanent Firestore storage (optionally upgrading them immediately to Pro).
 */
export async function batchImportEmailsToCloudDirectory(
  rawEmailsText: string,
  options: {
    profileId: UserProfilePresetId;
    durationValue: number;
    durationUnit: AccessDurationUnit;
    adminEmail: string;
    adminNotes?: string;
  }
): Promise<{ importedCount: number; skippedEmails: string[] }> {
  const tokens = rawEmailsText
    .split(/[\s,;\n\r]+/)
    .map((t) => normalizeEmail(t))
    .filter(Boolean);

  const uniqueEmails = Array.from(new Set(tokens));
  const validEmails: string[] = [];
  const skippedEmails: string[] = [];
  for (const e of uniqueEmails) {
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
      validEmails.push(e);
    } else {
      skippedEmails.push(e);
    }
  }

  const tpl = DEFAULT_USER_PROFILE_TEMPLATES[options.profileId] || DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];
  const nowIso = new Date().toISOString();
  const expiresAt = computeExpirationIso(nowIso, options.durationValue, options.durationUnit);

  let importedCount = 0;
  for (const email of validEmails) {
    const nameGuess = email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .slice(0, 120);
    const placeholder: RegisteredSBrailleUser = {
      id: emailToPreapprovedDirId(email),
      userToken: '',
      username: email.split('@')[0].replace(/[^a-z0-9_.-]/g, '').slice(0, 48),
      emailVerified: false,
      fullName: nameGuess,
      countryCode: '+92',
      whatsappNumber: '',
      fullWhatsapp: '—',
      email,
      accountType: 'Individual / Personal',
      requestType: options.profileId === 'full-access' ? 'ask-to-join' : 'try-before-buy',
      status: 'active',
      profileId: options.profileId,
      proUpgradeStatus: options.profileId === 'full-access' ? 'approved' : 'none',
      proUpgradeMessage: '',
      durationValue: options.durationValue,
      durationUnit: options.durationUnit,
      accessGrantedAt: nowIso,
      accessExpiresAt: expiresAt,
      bannedUntil: null,
      banReason: '',
      features: { ...tpl.features },
      limits: { ...tpl.limits },
      createdAt: nowIso,
      lastActiveAt: nowIso,
      totalActiveSeconds: 0,
      sessionCount: 0,
      exportsTodayCount: 0,
      embossPagesTodayCount: 0,
      lastQuotaDate: '',
      deviceInfo: {
        ipAddress: 'Cloud Import',
        userAgent: 'Imported from Firebase Auth',
        platformOs: 'Admin Panel Import',
        browserName: 'Firebase Auth Import',
        screenResolution: '',
        language: '',
        timezone: 'PKT',
      },
      adminNotes:
        safeStr(options.adminNotes, 400) ||
        'Imported permanently from Firebase Authentication list.',
      accessCode: '',
    };
    await saveAdminUserToCloudDirectory(placeholder, options.adminEmail);
    importedCount += 1;
  }

  return { importedCount, skippedEmails };
}

function computeExpirationIso(startIso: string, val: number, unit: AccessDurationUnit): string | null {
  if (unit === 'unlimited') return null;
  const start = new Date(startIso).getTime();
  const safeVal = Math.max(1, val || 1);
  const mult: Record<string, number> = {
    minutes: 60 * 1000,
    hours: 3600 * 1000,
    days: 24 * 3600 * 1000,
    weeks: 7 * 24 * 3600 * 1000,
    months: 30 * 24 * 3600 * 1000,
    years: 365 * 24 * 3600 * 1000,
  };
  return new Date(start + safeVal * (mult[unit] || mult.months)).toISOString();
}

function handleFirestoreErrorSafe(
  error: unknown,
  operationType: OperationType,
  path: string
): void {
  try {
    handleFirestoreError(error, operationType, path);
  } catch {
    // Already logged structured FirestoreErrorInfo JSON; allow non-blocking caller fallback
  }
}

/**
 * Merges cloud directory records with server-returned users, never dropping users from either side.
 */
export function mergeUsersWithCloudDirectory(
  serverUsers: RegisteredSBrailleUser[],
  cloudUsers: RegisteredSBrailleUser[]
): RegisteredSBrailleUser[] {
  const byEmail = new Map<string, RegisteredSBrailleUser>();
  const extrasById = new Map<string, RegisteredSBrailleUser>();

  for (const u of serverUsers) {
    if (!u || !u.id) continue;
    const email = normalizeEmail(u.email);
    if (email && !email.endsWith('@cloud.local')) {
      byEmail.set(email, u);
    } else {
      extrasById.set(u.id, u);
    }
  }

  for (const c of cloudUsers) {
    if (!c || !c.id) continue;
    const email = normalizeEmail(c.email);
    if (!email || email.endsWith('@cloud.local')) {
      const prevExtra = extrasById.get(c.id);
      extrasById.set(c.id, prevExtra ? { ...c, ...prevExtra } : c);
      continue;
    }
    const existing = byEmail.get(email);
    if (!existing) {
      byEmail.set(email, c);
      continue;
    }
    // Keep server tokens/passwords if any, but preserve permanent cloud plan & contact info
    const cloudIsPro = c.profileId === 'full-access' && existing.profileId !== 'full-access';
    const cloudIsNewerPro =
      c.profileId === 'full-access' &&
      c.accessExpiresAt !== undefined &&
      existing.accessExpiresAt !== c.accessExpiresAt;
    byEmail.set(email, {
      ...c,
      ...existing,
      fullName: existing.fullName || c.fullName,
      whatsappNumber: existing.whatsappNumber || c.whatsappNumber,
      fullWhatsapp:
        existing.fullWhatsapp && existing.fullWhatsapp !== '—'
          ? existing.fullWhatsapp
          : c.fullWhatsapp,
      profileId: cloudIsPro || cloudIsNewerPro ? c.profileId : existing.profileId,
      status: cloudIsPro ? c.status : existing.status,
      durationValue: cloudIsPro || cloudIsNewerPro ? c.durationValue : existing.durationValue,
      durationUnit: cloudIsPro || cloudIsNewerPro ? c.durationUnit : existing.durationUnit,
      accessExpiresAt: cloudIsPro || cloudIsNewerPro ? c.accessExpiresAt : existing.accessExpiresAt,
      features: cloudIsPro ? c.features : existing.features,
      limits: cloudIsPro ? c.limits : existing.limits,
      accessCode: existing.accessCode || c.accessCode,
      adminNotes: existing.adminNotes || c.adminNotes,
    });
  }

  // Final id-uniqueness guard so duplicate keys can never be returned even from cached vaults
  const seenIds = new Set<string>();
  const result: RegisteredSBrailleUser[] = [];
  for (const item of [...Array.from(byEmail.values()), ...Array.from(extrasById.values())]) {
    if (!item || !item.id || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    result.push(item);
  }
  return result;
}
