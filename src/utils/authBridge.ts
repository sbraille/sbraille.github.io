import type { User } from 'firebase/auth';
import { ensureCloudUserProfile } from './cloudLibraryService';
import { storeSignedLicensePass } from './licensePass';
import {
  clearPendingSignupProfile,
  readPendingSignupProfile,
} from '../data/profileOptions';
import type { RegisteredSBrailleUser, UserDeviceAndIpInfo } from '../types/adminConfig';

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
 * Keeps short-lived ID tokens out of localStorage.
 */
export async function exchangeFirebaseUserForSBrailleSession(
  firebaseUser: User,
  deviceInfo?: Partial<UserDeviceAndIpInfo>
): Promise<SBrailleFirebaseExchangeResult> {
  try {
    await ensureCloudUserProfile(firebaseUser);
  } catch {
    // Non-blocking: Cloud Library retries profile creation when opened
  }

  const signupProfile = readPendingSignupProfile(firebaseUser.email);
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

  if (data.licensePass) {
    storeSignedLicensePass(data.licensePass, data.licensePublicKey, data.serverTime);
  }

  return {
    ok: true,
    user: data.user as RegisteredSBrailleUser,
    userToken: String(data.userToken),
    adminToken: data.adminToken,
    adminUsername: data.adminUsername,
    adminExpiresAt: data.adminExpiresAt,
  };
}
