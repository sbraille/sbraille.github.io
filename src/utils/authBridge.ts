import type { User } from 'firebase/auth';
import { storeSignedLicensePass } from './licensePass';
import {
  clearPendingSignupProfile,
  readPendingSignupProfile,
} from '../data/profileOptions';
import { syncVerifiedUserToCloudDirectory } from './userDirectorySync';
import {
  DEFAULT_USER_PROFILE_TEMPLATES,
  type RegisteredSBrailleUser,
  type UserDeviceAndIpInfo,
} from '../types/adminConfig';

export interface SBrailleFirebaseExchangeResult {
  ok: boolean;
  user?: RegisteredSBrailleUser;
  userToken?: string;
  error?: string;
  requiresEmailVerification?: boolean;
  adminToken?: string;
  adminUsername?: string;
  adminExpiresAt?: string;
}

/**
 * Exchanges a verified Firebase Auth user (Google, Email/Password, or Email Link)
 * for an SBraille server session and 24-hour signed license pass.
 * Always writes permanently to Firestore `user_directory/{uid}` AND checks `license_grants`
 * so users and Pro upgrades are never lost across server restarts.
 */
export async function exchangeFirebaseUserForSBrailleSession(
  firebaseUser: User,
  deviceInfo?: Partial<UserDeviceAndIpInfo>
): Promise<SBrailleFirebaseExchangeResult> {
  const signupProfile = readPendingSignupProfile(firebaseUser.email);

  // Always sync permanently to Firestore first (independent of ephemeral server memory)
  const cloudGrantPromise = syncVerifiedUserToCloudDirectory(firebaseUser, {
    signupProfile: signupProfile || undefined,
    platformLabel: deviceInfo?.platformOs || deviceInfo?.browserName || 'SBraille Web',
  }).catch(() => null);

  const idToken = await firebaseUser.getIdToken(true);
  const res = await fetch('/api/user/firebase-login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      deviceInfo: deviceInfo || {},
      ...(signupProfile ? { signupProfile } : {}),
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.user || !data.userToken) {
    return {
      ok: false,
      error: data.error || 'Could not complete sign-in. Please verify your email and try again.',
      requiresEmailVerification: Boolean(data.requiresEmailVerification || res.status === 403),
    };
  }

  if (signupProfile) {
    clearPendingSignupProfile();
  }

  let resolvedUser = data.user as RegisteredSBrailleUser;
  const cloudGrant = await cloudGrantPromise;

  // Apply permanent Admin-issued Firestore Pro/license grant if server was reset or out of sync
  if (cloudGrant && cloudGrant.profileId === 'full-access' && resolvedUser.profileId !== 'full-access') {
    const proTpl = DEFAULT_USER_PROFILE_TEMPLATES['full-access'];
    resolvedUser = {
      ...resolvedUser,
      profileId: 'full-access',
      status: cloudGrant.status || 'active',
      proUpgradeStatus: 'approved',
      durationValue: cloudGrant.durationValue,
      durationUnit: cloudGrant.durationUnit,
      accessExpiresAt: cloudGrant.accessExpiresAt || null,
      accessCode: cloudGrant.accessCode || resolvedUser.accessCode,
      features: { ...proTpl.features },
      limits: {
        ...proTpl.limits,
        maxBrailleDisplayCells: cloudGrant.maxBrailleDisplayCells,
        maxPagesPerDocument: cloudGrant.maxPagesPerDocument,
      },
    };
  }

  if (data.licensePass) {
    storeSignedLicensePass(data.licensePass, data.licensePublicKey, data.serverTime);
  }

  return {
    ok: true,
    user: resolvedUser,
    userToken: String(data.userToken),
    adminToken: data.adminToken,
    adminUsername: data.adminUsername,
    adminExpiresAt: data.adminExpiresAt,
  };
}
