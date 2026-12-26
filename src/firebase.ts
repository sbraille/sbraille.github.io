import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  updateProfile,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  type User,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const hasValidFirebaseConfig = Boolean(
  firebaseConfig.projectId &&
    firebaseConfig.apiKey &&
    firebaseConfig.firestoreDatabaseId
);

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.file');
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Strictly in-memory cache for Google Drive OAuth access token (never written to localStorage/sessionStorage).
let cachedGoogleDriveAccessToken: string | null = null;

export function getGoogleDriveAccessToken(): string | null {
  return cachedGoogleDriveAccessToken;
}

export function setGoogleDriveAccessToken(token: string | null): void {
  cachedGoogleDriveAccessToken = token || null;
}

export function clearGoogleDriveAccessToken(): void {
  cachedGoogleDriveAccessToken = null;
}

const PENDING_EMAIL_LINK_STORAGE_KEY = 'sbraille_pending_email_link_v1';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function friendlyFirebaseAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead, or use Forgot Password.';
    case 'auth/weak-password':
      return 'Please choose a stronger password with at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts right now. Please wait a few minutes and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact SBraille support on WhatsApp (+92 300 5155202).';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Please allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in window was closed.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet. Please try Google sign-in or contact support.';
    case 'auth/unauthorized-continue-uri':
    case 'auth/invalid-continue-uri':
      return 'This website address is not authorized for email links yet. Please use Google or Email & Password sign-in.';
    case 'auth/invalid-action-code':
    case 'auth/expired-action-code':
      return 'That sign-in link has expired or was already used. Please request a fresh link.';
    case 'auth/requires-recent-login':
      return 'For your security, please sign out and sign in again before changing your password.';
    case 'auth/network-request-failed':
      return 'Unable to reach the sign-in service. Please check your internet connection and try again.';
    default:
      return error instanceof Error && error.message && !error.message.startsWith('Firebase:')
        ? error.message
        : 'Unable to complete sign-in right now. Please check your connection and try again.';
  }
}

export function getSafeEmailContinueUrl(): string {
  if (typeof window === 'undefined') return 'https://sbraille.ai.studio/';
  const origin = window.location.origin;
  const host = (window.location.hostname || '').toLowerCase();
  const isPublicWebHost =
    origin.startsWith('https://') &&
    host !== 'localhost' &&
    host !== '127.0.0.1' &&
    (host === 'sbraille.ai.studio' ||
      host === 'sbraille.github.io' ||
      host.endsWith('.run.app') ||
      host.endsWith('.ai.studio') ||
      host.endsWith('.github.io'));
  if (isPublicWebHost) {
    return `${origin}/`;
  }
  return 'https://sbraille.ai.studio/';
}

export async function signInWithGoogleForCloudSync(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  cachedGoogleDriveAccessToken = credential?.accessToken || null;
  return result.user;
}

export async function connectGoogleDriveAccount(): Promise<{
  user: User;
  accessToken: string;
}> {
  const driveProvider = new GoogleAuthProvider();
  driveProvider.addScope('https://www.googleapis.com/auth/drive.file');
  driveProvider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, driveProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken || null;
  if (!token) {
    throw new Error(
      'Google did not return Drive permission. Please allow Google Drive access when prompted.'
    );
  }
  cachedGoogleDriveAccessToken = token;
  return { user: result.user, accessToken: token };
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<{ user: User; verificationSent: boolean }> {
  const cleanEmail = email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const cleanName = (displayName || '').trim().slice(0, 120);
  if (cleanName) {
    try {
      await updateProfile(cred.user, { displayName: cleanName });
    } catch {
      // Non-blocking profile display name update
    }
  }
  let verificationSent = false;
  try {
    await sendEmailVerification(cred.user, { url: getSafeEmailContinueUrl() });
    verificationSent = true;
  } catch {
    verificationSent = false;
  }
  return { user: cred.user, verificationSent };
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  await cred.user.reload();
  return cred.user;
}

export async function resendVerificationEmailForCurrentUser(): Promise<void> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error('Please sign in first to resend your verification email.');
  }
  await sendEmailVerification(current, { url: getSafeEmailContinueUrl() });
}

export async function reloadCurrentFirebaseUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  return auth.currentUser;
}

export async function sendPasswordResetForEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  await sendPasswordResetEmail(auth, cleanEmail, { url: getSafeEmailContinueUrl() });
}

export async function sendPasswordlessSignInLink(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  await sendSignInLinkToEmail(auth, cleanEmail, {
    url: getSafeEmailContinueUrl(),
    handleCodeInApp: true,
  });
  try {
    sessionStorage.setItem(PENDING_EMAIL_LINK_STORAGE_KEY, cleanEmail);
  } catch {
    // Ignore sessionStorage errors
  }
  try {
    localStorage.setItem(PENDING_EMAIL_LINK_STORAGE_KEY, cleanEmail);
  } catch {
    // Ignore localStorage errors
  }
}

export function getSavedEmailLinkAddress(): string {
  try {
    const fromSession = (sessionStorage.getItem(PENDING_EMAIL_LINK_STORAGE_KEY) || '').trim();
    if (fromSession) return fromSession;
  } catch {
    // Ignore sessionStorage errors
  }
  try {
    return (localStorage.getItem(PENDING_EMAIL_LINK_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function isIncomingEmailLinkSignIn(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return isSignInWithEmailLink(auth, window.location.href);
  } catch {
    return false;
  }
}

export async function completeEmailLinkSignIn(emailOverride?: string): Promise<User> {
  const targetEmail = (emailOverride || getSavedEmailLinkAddress()).trim().toLowerCase();
  if (!targetEmail) {
    throw new Error('MISSING_EMAIL_FOR_LINK');
  }
  const result = await signInWithEmailLink(auth, targetEmail, window.location.href);
  try {
    sessionStorage.removeItem(PENDING_EMAIL_LINK_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    localStorage.removeItem(PENDING_EMAIL_LINK_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    window.history.replaceState({}, document.title, window.location.pathname);
  } catch {
    // Ignore history API errors
  }
  return result.user;
}

export function isCurrentUserPasswordProvider(): boolean {
  const current = auth.currentUser;
  if (!current) return false;
  return current.providerData.some((p) => p.providerId === 'password');
}

export async function changeFirebaseUserPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const current = auth.currentUser;
  if (!current || !current.email) {
    throw new Error('Please sign in again to change your password.');
  }
  const credential = EmailAuthProvider.credential(current.email, currentPassword);
  await reauthenticateWithCredential(current, credential);
  await updatePassword(current, newPassword);
}

export async function signOutFromCloudSync(): Promise<void> {
  cachedGoogleDriveAccessToken = null;
  await signOut(auth);
}

let connectionCheckStarted = false;
let onlineRetryRegistered = false;

export async function testFirestoreConnection(): Promise<void> {
  if (typeof window === 'undefined') return;

  if (!hasValidFirebaseConfig) {
    console.error('Please check your Firebase configuration.');
    return;
  }

  if (!navigator.onLine) {
    if (!onlineRetryRegistered) {
      onlineRetryRegistered = true;
      window.addEventListener(
        'online',
        () => {
          onlineRetryRegistered = false;
          connectionCheckStarted = false;
          void testFirestoreConnection();
        },
        { once: true }
      );
    }
    return;
  }

  if (connectionCheckStarted) return;
  connectionCheckStarted = true;

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn(
        'Cloud Firestore is temporarily unreachable; SBraille will operate in offline mode until connected.'
      );
      connectionCheckStarted = false;
      if (!onlineRetryRegistered) {
        onlineRetryRegistered = true;
        window.addEventListener(
          'online',
          () => {
            onlineRetryRegistered = false;
            connectionCheckStarted = false;
            void testFirestoreConnection();
          },
          { once: true }
        );
      }
    }
  }
}

void testFirestoreConnection();
