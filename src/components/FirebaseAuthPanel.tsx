import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  Send,
  UserCheck,
  User as UserIcon,
} from 'lucide-react';
import {
  completeEmailLinkSignIn,
  friendlyFirebaseAuthError,
  getSavedEmailLinkAddress,
  isIncomingEmailLinkSignIn,
  reloadCurrentFirebaseUser,
  resendVerificationEmailForCurrentUser,
  sendPasswordlessSignInLink,
  sendPasswordResetForEmail,
  signInWithEmailPassword,
  signInWithGoogleForCloudSync,
  signUpWithEmailPassword,
} from '../firebase';
import {
  ACCOUNT_TYPES,
  COMMON_COUNTRIES,
  COUNTRY_CODES,
  GENDER_OPTIONS,
  savePendingSignupProfile,
} from '../data/profileOptions';
import { screenReader } from '../utils/screenReaderAssistant';

export type FirebaseAuthMode =
  | 'signin'
  | 'signup'
  | 'email-link'
  | 'reset'
  | 'verify-email'
  | 'complete-link';

interface FirebaseAuthPanelProps {
  onAuthenticated: (user: User, providerLabel: string) => Promise<void>;
  requireVerifiedEmail?: boolean;
  compact?: boolean;
  onError?: (message: string) => void;
  onStatus?: (message: string) => void;
  onOpenAdminLogin?: () => void;
  googleButtonId?: string;
}

const PRIMARY_TABS: Array<{ id: 'signin' | 'signup' | 'email-link'; label: string }> = [
  { id: 'signin', label: 'Sign In' },
  { id: 'signup', label: 'Sign Up' },
  { id: 'email-link', label: 'Email Link' },
];

const GoogleMark: React.FC = () => (
  <svg
    className="w-5 h-5 shrink-0"
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.57.37-2.29V6.62H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const FirebaseAuthPanel: React.FC<FirebaseAuthPanelProps> = ({
  onAuthenticated,
  requireVerifiedEmail = true,
  compact = false,
  onError,
  onStatus,
  onOpenAdminLogin,
  googleButtonId = 'sbraille-google-signin-btn',
}) => {
  const [mode, setMode] = useState<FirebaseAuthMode>('signin');
  const [busy, setBusy] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string>('');
  const [localStatus, setLocalStatus] = useState<string>('');
  const [invalidField, setInvalidField] = useState<string>('');

  const [fullName, setFullName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [usernameCheck, setUsernameCheck] = useState<{
    checked: boolean;
    checking: boolean;
    available: boolean;
    message: string;
    suggestions: string[];
  }>({ checked: false, checking: false, available: true, message: '', suggestions: [] });
  const [countryCode, setCountryCode] = useState<string>('+92');
  const [whatsappNumber, setWhatsappNumber] = useState<string>('');
  const [gender, setGender] = useState<string>('');
  const [dateOfBirth, setDateOfBirth] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [country, setCountry] = useState<string>('Pakistan');
  const [accountType, setAccountType] = useState<string>('Individual / Personal');
  const [organizationName, setOrganizationName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [linkEmailPrompt, setLinkEmailPrompt] = useState<string>('');
  const [linkSentTo, setLinkSentTo] = useState<string>('');
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string>('');

  // Accessible spoken-word Math Challenge (server-signed with graceful local fallback)
  const [challengeToken, setChallengeToken] = useState<string>('');
  const [challengeQuestion, setChallengeQuestion] = useState<string>('');
  const [challengeAnswer, setChallengeAnswer] = useState<string>('');
  const [challengeFallbackExpected, setChallengeFallbackExpected] = useState<string | null>(null);
  const [challengeLoading, setChallengeLoading] = useState<boolean>(false);
  const [resendCooldownSec, setResendCooldownSec] = useState<number>(0);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const verifyHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const completeLinkInputRef = useRef<HTMLInputElement | null>(null);
  const resetEmailInputRef = useRef<HTMLInputElement | null>(null);
  const signinEmailRef = useRef<HTMLInputElement | null>(null);
  const signinPassRef = useRef<HTMLInputElement | null>(null);
  const signupNameRef = useRef<HTMLInputElement | null>(null);
  const signupUsernameRef = useRef<HTMLInputElement | null>(null);
  const signupWhatsappRef = useRef<HTMLInputElement | null>(null);
  const signupEmailRef = useRef<HTMLInputElement | null>(null);
  const signupPassRef = useRef<HTMLInputElement | null>(null);
  const signupConfirmRef = useRef<HTMLInputElement | null>(null);
  const signupCaptchaRef = useRef<HTMLInputElement | null>(null);
  const linkEmailRef = useRef<HTMLInputElement | null>(null);
  const todayIso = new Date().toISOString().slice(0, 10);

  const errorId = `${googleButtonId}-error-msg`;
  const hasMinLen = password.length >= 6;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const activeTabId = mode === 'reset' ? 'signin' : mode;

  const clearFeedback = () => {
    setLocalError('');
    setLocalStatus('');
    setInvalidField('');
  };

  const reportError = (msg: string, field = '') => {
    setLocalError(msg);
    setLocalStatus('');
    setInvalidField(field);
    onError?.(msg);
    screenReader.announce(msg, 'assertive');
  };

  const reportStatus = (msg: string) => {
    setLocalStatus(msg);
    setLocalError('');
    setInvalidField('');
    onStatus?.(msg);
    screenReader.announce(msg, 'polite');
  };

  const switchMode = (nextMode: FirebaseAuthMode, announceText?: string) => {
    setMode(nextMode);
    clearFeedback();
    if (announceText) {
      screenReader.announce(announceText, 'polite');
    }
    window.setTimeout(() => {
      if (nextMode === 'verify-email') verifyHeadingRef.current?.focus();
      if (nextMode === 'complete-link') completeLinkInputRef.current?.focus();
      if (nextMode === 'reset') resetEmailInputRef.current?.focus();
    }, 60);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % PRIMARY_TABS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + PRIMARY_TABS.length) % PRIMARY_TABS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = PRIMARY_TABS.length - 1;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      const target = PRIMARY_TABS[nextIdx];
      switchMode(target.id, `Switched to ${target.label}.`);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const loadMathChallenge = useCallback(async (announceFresh = false) => {
    setChallengeLoading(true);
    setChallengeAnswer('');
    try {
      const res = await fetch('/api/user/math-challenge', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.challengeToken && data.questionText) {
        setChallengeToken(String(data.challengeToken));
        setChallengeQuestion(String(data.questionText));
        setChallengeFallbackExpected(null);
        if (announceFresh) {
          screenReader.announce(`New math question: ${data.questionText}`, 'polite');
        }
        return;
      }
      throw new Error('Challenge unavailable');
    } catch {
      const a = 4 + Math.floor(Math.random() * 11);
      const b = 2 + Math.floor(Math.random() * 8);
      const q = `What is ${a} plus ${b}?`;
      setChallengeToken('');
      setChallengeQuestion(q);
      setChallengeFallbackExpected(String(a + b));
      if (announceFresh) {
        screenReader.announce(`New math question: ${q}`, 'polite');
      }
    } finally {
      setChallengeLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode === 'signup' && !challengeQuestion && !challengeLoading) {
      void loadMathChallenge(false);
    }
  }, [mode, challengeQuestion, challengeLoading, loadMathChallenge]);

  useEffect(() => {
    if (resendCooldownSec <= 0) return;
    const t = window.setTimeout(() => setResendCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldownSec]);

  const verifyCurrentMathChallenge = async (): Promise<boolean> => {
    const cleanAns = challengeAnswer.trim();
    if (!cleanAns) {
      reportError('Please answer the math check question before creating your account.', 'signup-captcha');
      signupCaptchaRef.current?.focus();
      return false;
    }
    if (challengeToken) {
      try {
        const res = await fetch('/api/user/verify-math-challenge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ challengeToken, challengeAnswer: cleanAns }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          if (data.newChallenge?.challengeToken && data.newChallenge?.questionText) {
            setChallengeToken(String(data.newChallenge.challengeToken));
            setChallengeQuestion(String(data.newChallenge.questionText));
            setChallengeFallbackExpected(null);
            setChallengeAnswer('');
          } else {
            await loadMathChallenge(false);
          }
          reportError(
            data.error || 'That answer was not right. Please solve the new math question.',
            'signup-captcha'
          );
          signupCaptchaRef.current?.focus();
          return false;
        }
        return true;
      } catch {
        // Fall through to fresh check below if network temporarily dropped
        reportError('Could not verify the math check right now. Please check your internet connection.', 'signup-captcha');
        return false;
      }
    }
    if (challengeFallbackExpected !== null && cleanAns !== challengeFallbackExpected) {
      await loadMathChallenge(false);
      reportError('That answer was not right. Please solve the new math question.', 'signup-captcha');
      signupCaptchaRef.current?.focus();
      return false;
    }
    return true;
  };

  const finishWithUser = async (user: User, providerLabel: string) => {
    if (requireVerifiedEmail && !user.emailVerified) {
      setPendingVerifyEmail(user.email || email.trim().toLowerCase());
      setMode('verify-email');
      setResendCooldownSec(30);
      reportStatus(
        `We sent a verification link to ${user.email || 'your email'}. Open it, then select "I Verified — Continue".`
      );
      window.setTimeout(() => verifyHeadingRef.current?.focus(), 60);
      return;
    }
    await onAuthenticated(user, providerLabel);
  };

  useEffect(() => {
    if (!isIncomingEmailLinkSignIn()) return;
    const saved = getSavedEmailLinkAddress();
    if (!saved) {
      setMode('complete-link');
      reportStatus('Enter the email address where you received the sign-in link to finish signing in.');
      window.setTimeout(() => completeLinkInputRef.current?.focus(), 60);
      return;
    }
    let cancelled = false;
    (async () => {
      setBusy(true);
      try {
        const user = await completeEmailLinkSignIn(saved);
        if (!cancelled) {
          await finishWithUser(user, 'Email Link');
        }
      } catch (err) {
        if (!cancelled) {
          setMode('complete-link');
          reportError(friendlyFirebaseAuthError(err));
          window.setTimeout(() => completeLinkInputRef.current?.focus(), 60);
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setBusy(true);
    clearFeedback();
    try {
      const user = await signInWithGoogleForCloudSync();
      await finishWithUser(user, 'Google');
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        reportStatus('Google sign-in window was closed.');
      } else {
        reportError(friendlyFirebaseAuthError(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      reportError('Please enter a valid email address.', 'signin-email');
      signinEmailRef.current?.focus();
      return;
    }
    if (!password) {
      reportError('Please enter your password.', 'signin-password');
      signinPassRef.current?.focus();
      return;
    }
    setBusy(true);
    clearFeedback();
    try {
      const user = await signInWithEmailPassword(cleanEmail, password);
      setPassword('');
      await finishWithUser(user, 'Email & Password');
    } catch (err) {
      reportError(friendlyFirebaseAuthError(err), 'signin-password');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckUsernameAvailability = async (rawValue?: string) => {
    const candidate = (rawValue !== undefined ? rawValue : username)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '');
    if (candidate.length < 3) {
      const msg = 'Username must be at least 3 characters (letters, numbers, dot, underscore, or dash).';
      setUsernameCheck({ checked: true, checking: false, available: false, message: msg, suggestions: [] });
      screenReader.announce(msg, 'assertive');
      return false;
    }
    setUsernameCheck((prev) => ({ ...prev, checking: true }));
    try {
      const res = await fetch(`/api/user/check-username?username=${encodeURIComponent(candidate)}`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      const available = Boolean(data.available);
      const suggestions = Array.isArray(data.suggestions) ? data.suggestions.map(String) : [];
      const msg = available
        ? `Username "${candidate}" is available.`
        : data.message || `Username "${candidate}" is already taken.`;
      setUsernameCheck({ checked: true, checking: false, available, message: msg, suggestions });
      screenReader.announce(msg, 'polite');
      return available;
    } catch {
      const msg = 'Could not check availability right now — we will verify when you submit.';
      setUsernameCheck({ checked: true, checking: false, available: true, message: msg, suggestions: [] });
      return true;
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanName = fullName.trim();
    const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    const cleanWaDigits = whatsappNumber.replace(/[^\d]/g, '');
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) {
      reportError('Please enter your full name.', 'signup-name');
      signupNameRef.current?.focus();
      return;
    }
    if (cleanUser.length < 3) {
      reportError('Please choose a username with at least 3 characters.', 'signup-username');
      signupUsernameRef.current?.focus();
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      reportError('Please enter a valid email address.', 'signup-email');
      signupEmailRef.current?.focus();
      return;
    }
    if (cleanWaDigits.length < 6) {
      reportError('Please enter a valid WhatsApp number (at least 6 digits).', 'signup-whatsapp');
      signupWhatsappRef.current?.focus();
      return;
    }
    if (password.length < 6) {
      reportError('Please choose a password with at least 6 characters.', 'signup-password');
      signupPassRef.current?.focus();
      return;
    }
    if (password !== confirmPassword) {
      reportError('Passwords do not match. Please type the same password in both boxes.', 'signup-confirm');
      signupConfirmRef.current?.focus();
      return;
    }
    setBusy(true);
    clearFeedback();
    try {
      const challengeOk = await verifyCurrentMathChallenge();
      if (!challengeOk) {
        return;
      }
      savePendingSignupProfile({
        email: cleanEmail,
        fullName: cleanName,
        username: cleanUser,
        countryCode,
        whatsappNumber: cleanWaDigits,
        gender,
        dateOfBirth,
        city: city.trim(),
        country: country.trim(),
        accountType,
        organizationName: organizationName.trim(),
      });
      const { user, verificationSent } = await signUpWithEmailPassword(cleanEmail, password, cleanName);
      setPassword('');
      setConfirmPassword('');
      setChallengeAnswer('');
      if (requireVerifiedEmail && !user.emailVerified) {
        setPendingVerifyEmail(cleanEmail);
        setMode('verify-email');
        setResendCooldownSec(30);
        reportStatus(
          verificationSent
            ? `Account created! We sent a verification link to ${cleanEmail}. Open it in your inbox, then select "I Verified — Continue".`
            : `Account created for ${cleanEmail}. Select "Resend email" below to send the link.`
        );
        window.setTimeout(() => verifyHeadingRef.current?.focus(), 60);
      } else {
        await finishWithUser(user, 'Email & Password');
      }
    } catch (err) {
      reportError(friendlyFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      reportError('Please enter the email address for your account.', 'reset-email');
      resetEmailInputRef.current?.focus();
      return;
    }
    setBusy(true);
    clearFeedback();
    try {
      await sendPasswordResetForEmail(cleanEmail);
      reportStatus(
        `If an account exists for ${cleanEmail}, we sent a password reset link. Please check your inbox and Spam folder.`
      );
    } catch (err) {
      reportError(friendlyFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendEmailLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      reportError('Please enter a valid email address to receive your sign-in link.', 'link-email');
      linkEmailRef.current?.focus();
      return;
    }
    setBusy(true);
    clearFeedback();
    try {
      await sendPasswordlessSignInLink(cleanEmail);
      setLinkSentTo(cleanEmail);
      reportStatus(
        `Sign-in link sent to ${cleanEmail}. Open the email and double-tap the link to sign in automatically.`
      );
    } catch (err) {
      reportError(friendlyFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteManualEmailLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanEmail = linkEmailPrompt.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      reportError('Please enter the email address where you received the sign-in link.', 'complete-email');
      completeLinkInputRef.current?.focus();
      return;
    }
    setBusy(true);
    clearFeedback();
    try {
      const user = await completeEmailLinkSignIn(cleanEmail);
      await finishWithUser(user, 'Email Link');
    } catch (err) {
      reportError(friendlyFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerifiedAndContinue = async () => {
    if (busy) return;
    setBusy(true);
    clearFeedback();
    try {
      const refreshed = await reloadCurrentFirebaseUser();
      if (!refreshed) {
        setMode('signin');
        reportError('Please sign in with your email and password to continue.');
        return;
      }
      if (!refreshed.emailVerified) {
        reportError(
          `Your email (${refreshed.email || pendingVerifyEmail}) is not verified yet. Open the link in your inbox (also check Spam or Junk), then try again.`
        );
        return;
      }
      await onAuthenticated(refreshed, 'Email & Password');
    } catch (err) {
      reportError(friendlyFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (busy || resendCooldownSec > 0) return;
    setBusy(true);
    clearFeedback();
    try {
      await resendVerificationEmailForCurrentUser();
      setResendCooldownSec(30);
      reportStatus(`Sent a fresh verification link to ${pendingVerifyEmail || 'your email address'}.`);
    } catch (err) {
      reportError(friendlyFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm placeholder:text-slate-400 focus:outline-none focus:border-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 transition-colors';

  const errorInputClass = 'border-rose-400 focus:border-rose-400';

  return (
    <div className={compact ? 'space-y-4 text-left' : 'space-y-4'}>
      {localError && (
        <div
          id={errorId}
          role="alert"
          className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-400/70 text-rose-100 text-sm font-medium leading-relaxed"
        >
          {localError}
        </div>
      )}
      {localStatus && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-400/60 text-emerald-100 text-sm font-medium leading-relaxed"
        >
          {localStatus}
        </div>
      )}

      {mode === 'signin' && (
        <>
          <button
            id={googleButtonId}
            type="button"
            onClick={() => void handleGoogleSignIn()}
            disabled={busy}
            className="w-full min-h-[50px] py-3 px-5 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-bold text-sm sm:text-base flex items-center justify-center gap-3 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <GoogleMark />
            <span>{busy ? 'Please wait...' : 'Continue with Google'}</span>
          </button>

          <div className="flex items-center gap-3 text-xs text-slate-400" aria-hidden="true">
            <span className="h-px flex-1 bg-slate-800" />
            <span>or sign in with email</span>
            <span className="h-px flex-1 bg-slate-800" />
          </div>
        </>
      )}

      {/* Sign In with Email & Password */}
      {mode === 'signin' && (
        <form
          id={`${googleButtonId}-panel-signin`}
          role="tabpanel"
          aria-labelledby={`${googleButtonId}-tab-signin`}
          onSubmit={handleEmailSignIn}
          noValidate
          className="space-y-3.5"
        >
          <div>
            <label
              htmlFor={`${googleButtonId}-signin-email`}
              className="block text-sm font-semibold text-slate-100 mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={signinEmailRef}
                id={`${googleButtonId}-signin-email`}
                type="email"
                required
                autoComplete="email"
                aria-invalid={invalidField === 'signin-email'}
                aria-describedby={invalidField === 'signin-email' && localError ? errorId : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={`${inputClass} pl-10 ${invalidField === 'signin-email' ? errorInputClass : ''}`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor={`${googleButtonId}-signin-pass`}
                className="block text-sm font-semibold text-slate-100"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => switchMode('reset', 'Switched to password reset.')}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer min-h-[28px] px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 rounded"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={signinPassRef}
                id={`${googleButtonId}-signin-pass`}
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                aria-invalid={invalidField === 'signin-password'}
                aria-describedby={invalidField === 'signin-password' && localError ? errorId : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`${inputClass} pl-10 pr-12 ${invalidField === 'signin-password' ? errorInputClass : ''}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg text-slate-300 hover:text-white cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[50px] py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{busy ? 'Signing in...' : 'Sign In'}</span>
          </button>

          <div
            className={`pt-3 border-t border-slate-800 grid gap-2 ${
              onOpenAdminLogin ? 'grid-cols-3' : 'grid-cols-2'
            }`}
            aria-label="More account options"
          >
            <button
              type="button"
              id={`${googleButtonId}-open-signup`}
              onClick={() => switchMode('signup', 'Opened Sign Up form.')}
              aria-label="Sign up for a new free SBraille account"
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs sm:text-sm font-semibold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              Sign Up
            </button>
            <button
              type="button"
              id={`${googleButtonId}-open-email-link`}
              onClick={() => switchMode('email-link', 'Opened Email Link sign-in.')}
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs sm:text-sm font-semibold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              Email Link
            </button>
            {onOpenAdminLogin && (
              <button
                type="button"
                id={`${googleButtonId}-open-admin-login`}
                onClick={onOpenAdminLogin}
                aria-label="Open Administrator username login"
                className="min-h-[44px] px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-semibold transition cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                Admin Login
              </button>
            )}
          </div>
        </form>
      )}

      {/* Structured Sign Up Form (only rendered after pressing Sign Up) */}
      {mode === 'signup' && (
        <form
          id={`${googleButtonId}-panel-signup`}
          onSubmit={handleEmailSignUp}
          noValidate
          className="space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <h3 className="text-base font-bold text-white">Create Free Account</h3>
            <button
              type="button"
              onClick={() => switchMode('signin', 'Returned to sign in.')}
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer min-h-[36px] px-2"
            >
              Back to Sign In
            </button>
          </div>
          <fieldset className="space-y-3 border-0 p-0 m-0">
            <legend className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
              Account Details
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-name`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Full Name <span className="text-rose-400" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={signupNameRef}
                    id={`${googleButtonId}-signup-name`}
                    type="text"
                    required
                    autoComplete="name"
                    aria-invalid={invalidField === 'signup-name'}
                    aria-describedby={invalidField === 'signup-name' && localError ? errorId : undefined}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className={`${inputClass} pl-10 ${invalidField === 'signup-name' ? errorInputClass : ''}`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-username`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Username <span className="text-rose-400" aria-hidden="true">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    ref={signupUsernameRef}
                    id={`${googleButtonId}-signup-username`}
                    type="text"
                    required
                    autoComplete="username"
                    aria-invalid={invalidField === 'signup-username'}
                    aria-describedby={`${googleButtonId}-username-status`}
                    value={username}
                    onChange={(e) => {
                      const cleaned = e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, '');
                      setUsername(cleaned);
                      setUsernameCheck((prev) => ({ ...prev, checked: false, suggestions: [] }));
                    }}
                    placeholder="e.g. ahmad_braille"
                    className={`${inputClass} font-mono ${invalidField === 'signup-username' ? errorInputClass : ''}`}
                  />
                  <button
                    type="button"
                    disabled={usernameCheck.checking || busy}
                    onClick={() => void handleCheckUsernameAvailability()}
                    className="min-h-[48px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-xs shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {usernameCheck.checking ? '...' : 'Check'}
                  </button>
                </div>
                <div id={`${googleButtonId}-username-status`} aria-live="polite">
                  {usernameCheck.checked && (
                    <p
                      className={`mt-1 text-xs font-medium ${
                        usernameCheck.available ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {usernameCheck.message}
                    </p>
                  )}
                  {usernameCheck.checked && !usernameCheck.available && usernameCheck.suggestions.length > 0 && (
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
                      <span>Try:</span>
                      {usernameCheck.suggestions.slice(0, 3).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setUsername(s);
                            setUsernameCheck({
                              checked: true,
                              checking: false,
                              available: true,
                              message: `Username "${s}" selected.`,
                              suggestions: [],
                            });
                            screenReader.announce(`Selected username ${s}.`, 'polite');
                          }}
                          className="text-amber-300 hover:text-amber-200 underline underline-offset-2 font-mono cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor={`${googleButtonId}-signup-email`}
                className="block text-sm font-semibold text-slate-100 mb-1.5"
              >
                Email Address <span className="text-rose-400" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={signupEmailRef}
                  id={`${googleButtonId}-signup-email`}
                  type="email"
                  required
                  autoComplete="email"
                  aria-invalid={invalidField === 'signup-email'}
                  aria-describedby={invalidField === 'signup-email' && localError ? errorId : undefined}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={`${inputClass} pl-10 ${invalidField === 'signup-email' ? errorInputClass : ''}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-pass`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Password <span className="text-rose-400" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={signupPassRef}
                    id={`${googleButtonId}-signup-pass`}
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    aria-invalid={invalidField === 'signup-password'}
                    aria-describedby={`${googleButtonId}-pw-rules`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className={`${inputClass} pl-10 pr-12 ${invalidField === 'signup-password' ? errorInputClass : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                    aria-pressed={showPassword}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg text-slate-300 hover:text-white cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-confirm`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Confirm Password <span className="text-rose-400" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={signupConfirmRef}
                    id={`${googleButtonId}-signup-confirm`}
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    aria-invalid={invalidField === 'signup-confirm'}
                    aria-describedby={`${googleButtonId}-pw-rules`}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`${inputClass} pl-10 ${invalidField === 'signup-confirm' ? errorInputClass : ''}`}
                  />
                </div>
              </div>
            </div>

            <ul
              id={`${googleButtonId}-pw-rules`}
              aria-live="polite"
              className="flex flex-wrap gap-x-4 gap-y-1 text-xs pt-0.5"
            >
              <li
                className={`inline-flex items-center gap-1.5 ${
                  hasMinLen ? 'text-emerald-300 font-semibold' : 'text-slate-400'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>6 or more characters</span>
              </li>
              <li
                className={`inline-flex items-center gap-1.5 ${
                  passwordsMatch ? 'text-emerald-300 font-semibold' : 'text-slate-400'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Passwords match</span>
              </li>
            </ul>
          </fieldset>

          <fieldset className="pt-3.5 border-t border-slate-800 space-y-3 border-x-0 border-b-0 p-0 m-0">
            <legend className="text-xs font-bold uppercase tracking-wider text-amber-300 pt-1">
              Contact &amp; Personal Details
            </legend>

            <div>
              <label
                htmlFor={`${googleButtonId}-signup-whatsapp`}
                className="block text-sm font-semibold text-slate-100 mb-1.5"
              >
                WhatsApp Number <span className="text-rose-400" aria-hidden="true">*</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Country Calling Code"
                  value={countryCode}
                  onChange={(e) => {
                    const nextCode = e.target.value;
                    setCountryCode(nextCode);
                    const matched = COUNTRY_CODES.find((c) => c.code === nextCode);
                    if (matched && (!country || COUNTRY_CODES.some((c) => c.country === country))) {
                      setCountry(matched.country);
                    }
                  }}
                  className="sm:w-44 min-h-[48px] px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-medium focus:outline-none focus:border-amber-400"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  ref={signupWhatsappRef}
                  id={`${googleButtonId}-signup-whatsapp`}
                  type="tel"
                  required
                  autoComplete="tel-national"
                  aria-invalid={invalidField === 'signup-whatsapp'}
                  aria-describedby={invalidField === 'signup-whatsapp' && localError ? errorId : undefined}
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="300 1234567"
                  className={`${inputClass} flex-1 min-w-0 ${invalidField === 'signup-whatsapp' ? errorInputClass : ''}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-gender`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Gender <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <select
                  id={`${googleButtonId}-signup-gender`}
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={inputClass}
                >
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-dob`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Date of Birth <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id={`${googleButtonId}-signup-dob`}
                  type="date"
                  autoComplete="bday"
                  max={todayIso}
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-city`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  City <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id={`${googleButtonId}-signup-city`}
                  type="text"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Lahore"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-country`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Country <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <select
                  id={`${googleButtonId}-signup-country`}
                  autoComplete="country-name"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select country</option>
                  {COMMON_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-role`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Account Role
                </label>
                <select
                  id={`${googleButtonId}-signup-role`}
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  className={inputClass}
                >
                  {ACCOUNT_TYPES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${googleButtonId}-signup-org`}
                  className="block text-sm font-semibold text-slate-100 mb-1.5"
                >
                  Organization / School <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id={`${googleButtonId}-signup-org`}
                  type="text"
                  autoComplete="organization"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="School, press, or institute"
                  className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          <div className="pt-3.5 border-t border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${googleButtonId}-signup-captcha`}
                className="block text-sm font-semibold text-slate-100"
              >
                {challengeLoading
                  ? 'Math check: loading question...'
                  : challengeQuestion
                    ? `Math check: ${challengeQuestion}`
                    : 'Math check'}
              </label>
              <button
                type="button"
                disabled={challengeLoading || busy}
                onClick={() => void loadMathChallenge(true)}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer min-h-[32px] px-1 whitespace-nowrap disabled:opacity-50"
              >
                New question
              </button>
            </div>
            <input
              ref={signupCaptchaRef}
              id={`${googleButtonId}-signup-captcha`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              required
              aria-invalid={invalidField === 'signup-captcha'}
              aria-describedby={`${googleButtonId}-captcha-hint`}
              value={challengeAnswer}
              onChange={(e) => setChallengeAnswer(e.target.value)}
              placeholder="Type the number"
              className={`${inputClass} ${invalidField === 'signup-captcha' ? errorInputClass : ''}`}
            />
            <p id={`${googleButtonId}-captcha-hint`} className="text-xs text-slate-400">
              Simple spoken math question to block bots — no visual puzzles.
            </p>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[50px] py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{busy ? 'Creating account...' : 'Create Free Account'}</span>
          </button>

          <p className="text-xs text-slate-400 text-center">
            Prefer no password?{' '}
            <button
              type="button"
              onClick={() => switchMode('email-link', 'Switched to Email Link sign-in.')}
              className="text-amber-300 hover:text-amber-200 font-semibold underline underline-offset-4 cursor-pointer"
            >
              Use an Email Link instead
            </button>
          </p>
        </form>
      )}

      {/* Passwordless Email Link */}
      {mode === 'email-link' && (
        <form
          id={`${googleButtonId}-panel-email-link`}
          onSubmit={handleSendEmailLink}
          noValidate
          className="space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <h3 className="text-base font-bold text-white">Email Link Sign-In</h3>
            <button
              type="button"
              onClick={() => switchMode('signin', 'Returned to sign in.')}
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer min-h-[36px] px-2"
            >
              Back to Sign In
            </button>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Sign in with no password. Enter your email and we will send a one-tap link straight to your inbox.
          </p>
          <div>
            <label
              htmlFor={`${googleButtonId}-link-email`}
              className="block text-sm font-semibold text-slate-100 mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={linkEmailRef}
                id={`${googleButtonId}-link-email`}
                type="email"
                required
                autoComplete="email"
                aria-invalid={invalidField === 'link-email'}
                aria-describedby={invalidField === 'link-email' && localError ? errorId : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={`${inputClass} pl-10 ${invalidField === 'link-email' ? errorInputClass : ''}`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[50px] py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {busy
                ? 'Sending link...'
                : linkSentTo
                  ? 'Send Another Sign-In Link'
                  : 'Send Sign-In Link'}
            </span>
          </button>
        </form>
      )}

      {/* Forgot Password */}
      {mode === 'reset' && (
        <form onSubmit={handleSendPasswordReset} noValidate className="space-y-3.5">
          <p className="text-sm text-slate-300 leading-relaxed">
            Enter your account email and we will send you a secure link to choose a new password.
          </p>
          <div>
            <label
              htmlFor={`${googleButtonId}-reset-email`}
              className="block text-sm font-semibold text-slate-100 mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={resetEmailInputRef}
                id={`${googleButtonId}-reset-email`}
                type="email"
                required
                autoComplete="email"
                aria-invalid={invalidField === 'reset-email'}
                aria-describedby={invalidField === 'reset-email' && localError ? errorId : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={`${inputClass} pl-10 ${invalidField === 'reset-email' ? errorInputClass : ''}`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[50px] py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{busy ? 'Sending link...' : 'Send Reset Link'}</span>
          </button>

          <button
            type="button"
            onClick={() => switchMode('signin', 'Returned to sign in.')}
            className="w-full min-h-[44px] text-sm font-semibold text-slate-300 hover:text-white underline underline-offset-4 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 rounded-lg"
          >
            Back to Sign In
          </button>
        </form>
      )}

      {/* Verify Email Step */}
      {mode === 'verify-email' && (
        <div className="space-y-4 pt-1 border-t border-slate-800">
          <h3
            ref={verifyHeadingRef}
            tabIndex={-1}
            className="text-base font-bold text-white flex items-center gap-2 focus:outline-none"
          >
            <Mail className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>Verify your email address</span>
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Open the verification link sent to{' '}
            <strong className="text-white">{pendingVerifyEmail || email || 'your email'}</strong>{' '}
            (check Spam or Junk if you do not see it), then press the button below.
          </p>
          <button
            type="button"
            onClick={() => void handleCheckVerifiedAndContinue()}
            disabled={busy}
            className="w-full min-h-[50px] py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{busy ? 'Checking...' : 'I Verified — Continue'}</span>
          </button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <button
              type="button"
              onClick={() => void handleResendVerification()}
              disabled={busy || resendCooldownSec > 0}
              className="text-amber-300 hover:text-amber-200 disabled:opacity-50 font-semibold underline underline-offset-4 inline-flex items-center gap-1.5 min-h-[40px] cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{resendCooldownSec > 0 ? `Resend in ${resendCooldownSec}s` : 'Resend email'}</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('signin', 'Returned to sign in.')}
              className="text-slate-300 hover:text-white underline underline-offset-4 min-h-[40px] cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        </div>
      )}

      {/* Cross-device Passwordless Link Confirmation */}
      {mode === 'complete-link' && (
        <form onSubmit={handleCompleteManualEmailLink} noValidate className="space-y-4 pt-1 border-t border-slate-800">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>Confirm your email address</span>
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Type the email address where you received the sign-in link to finish signing in safely.
          </p>
          <div>
            <label
              htmlFor={`${googleButtonId}-confirm-link-email`}
              className="block text-sm font-semibold text-slate-100 mb-1.5"
            >
              Email Address
            </label>
            <input
              ref={completeLinkInputRef}
              id={`${googleButtonId}-confirm-link-email`}
              type="email"
              required
              autoComplete="email"
              aria-invalid={invalidField === 'complete-email'}
              aria-describedby={invalidField === 'complete-email' && localError ? errorId : undefined}
              value={linkEmailPrompt}
              onChange={(e) => setLinkEmailPrompt(e.target.value)}
              placeholder="name@example.com"
              className={`${inputClass} ${invalidField === 'complete-email' ? errorInputClass : ''}`}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[50px] py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-sm sm:text-base cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {busy ? 'Signing in...' : 'Complete Sign-In'}
          </button>
        </form>
      )}
    </div>
  );
};
