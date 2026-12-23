import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ShieldCheck,
  User,
  Phone,
  Mail,
  Lock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Ban,
  Clock,
  ArrowRight,
  RefreshCw,
  Volume2,
  VolumeX,
  Play,
  Square,
  Globe,
  Printer,
  BookOpen,
  Keyboard,
  Award,
  Film,
  MessageSquare,
  Calculator,
  Search,
  Eye,
  EyeOff,
  Building2,
  MapPin,
  ExternalLink,
  Sliders,
  UserCheck,
  LogOut,
  KeyRound,
  UserCog,
  Download,
  Menu,
  X,
} from 'lucide-react';
import {
  RegisteredSBrailleUser,
  UserDeviceAndIpInfo,
  PredefinedUserProfileTemplate,
  InstitutionalLicensePlan,
} from '../types/adminConfig';
import { screenReader } from '../utils/screenReaderAssistant';
import { FooterCopyrightUpdates } from './AppFooter';
import { PricingPlansShowcase } from './PricingPlansShowcase';
import { NativeDownloadsPanel } from './NativeDownloadsPanel';
import {
  SBRAILLE_DOWNLOADS_PAGE_URL,
  SBRAILLE_RELEASES_LATEST_URL,
  SBRAILLE_WEBSITE_URL,
  useLatestReleaseInfo,
} from '../hooks/useLatestReleaseInfo';
import {
  ANNUAL_PRO_PLANS,
  PaidPlanId,
  calculateAnnualPlanPricing,
  formatPkr,
  getPlanDisplayLabelById,
} from '../data/pricingPlans';
import {
  buildOneDayTrialWhatsappUrl,
  claimOneDayWhatsappTrial,
  getOneDayTrialStatus,
} from '../utils/oneDayTrial';
import { storeSignedLicensePass } from '../utils/licensePass';

export type SignedInAccountTab =
  | 'overview'
  | 'edit-profile'
  | 'change-password'
  | 'upgrade-pro'
  | 'downloads';

interface WelcomeAccessModalProps {
  existingUser: RegisteredSBrailleUser | null;
  userToken?: string | null;
  isOnline: boolean;
  blockReason?: 'banned' | 'expired' | 'removed' | null;
  blockMessage?: string;
  trialTemplate: PredefinedUserProfileTemplate;
  welcomeSpeechEnabled?: boolean;
  isWelcomeSpeechPlaying?: boolean;
  initialAccountTab?: SignedInAccountTab;
  autoSignInNextTime?: boolean;
  onToggleAutoSignInNextTime?: (enabled: boolean) => void;
  onToggleWelcomeSpeech?: () => void;
  onReplayWelcomeSpeech?: () => void;
  onStartGuidedTour?: (lang: 'ur' | 'en') => void;
  onOpenBusinessVideo?: (lang: 'ur' | 'en') => void;
  onOpenUserGuide?: (initialChapterId?: string) => void;
  onOpenStartupWizard?: () => void;
  onAccessGranted: (
    user: RegisteredSBrailleUser,
    userToken: string,
    isFirstTimeEmailConfirmation?: boolean,
    autoSignInPreference?: boolean
  ) => void;
  onUserUpdated?: (user: RegisteredSBrailleUser) => void;
  onSignOut?: () => void;
  onReturnToApp?: () => void;
  onRefreshStatus: () => Promise<void>;
  onOpenAdminPanel?: () => void;
}

const COUNTRY_CODES = [
  { code: '+92', label: '🇵🇰 Pakistan (+92)' },
  { code: '+966', label: '🇸🇦 Saudi Arabia (+966)' },
  { code: '+971', label: '🇦🇪 UAE (+971)' },
  { code: '+44', label: '🇬🇧 UK (+44)' },
  { code: '+1', label: '🇺🇸 USA / Canada (+1)' },
  { code: '+91', label: '🇮🇳 India (+91)' },
  { code: '+880', label: '🇧🇩 Bangladesh (+880)' },
  { code: '+90', label: '🇹🇷 Türkiye (+90)' },
  { code: '+60', label: '🇲🇾 Malaysia (+60)' },
  { code: '+20', label: '🇪🇬 Egypt (+20)' },
  { code: '+27', label: '🇿🇦 South Africa (+27)' },
  { code: '+61', label: '🇦🇺 Australia (+61)' },
  { code: '+49', label: '🇩🇪 Germany (+49)' },
  { code: '+33', label: '🇫🇷 France (+33)' },
];

const ACCOUNT_TYPES = [
  'Individual / Personal',
  'Student / Reader',
  'Braille Teacher / Educator',
  'School / Educational Institute',
  'Braille Press / Organization',
  'NGO / Rehabilitation Center',
];

const SHAHID_WHATSAPP_NUMBER = '923005155202';
const SHAHID_WHATSAPP_DISPLAY = '+92 300 5155202';
const AUTO_SIGNIN_STORAGE_KEY = 'sbraille_v1_auto_signin_next_time';

function buildWhatsappChatUrl(prefilledText: string): string {
  return `https://wa.me/${SHAHID_WHATSAPP_NUMBER}?text=${encodeURIComponent(prefilledText)}`;
}

function collectClientDeviceInfo(): Partial<UserDeviceAndIpInfo> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {};
  }
  const ua = navigator.userAgent || 'Unknown';
  let platformOs = navigator.platform || 'Unknown OS';
  if (/Windows/i.test(ua)) platformOs = 'Windows';
  else if (/Android/i.test(ua)) platformOs = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) platformOs = 'iOS';
  else if (/Mac OS X|Macintosh/i.test(ua)) platformOs = 'macOS';
  else if (/Linux/i.test(ua)) platformOs = 'Linux';

  let browserName = 'Browser';
  if (/Edg\//i.test(ua)) browserName = 'Microsoft Edge';
  else if (/OPR\/|Opera/i.test(ua)) browserName = 'Opera';
  else if (/Chrome\//i.test(ua)) browserName = 'Google Chrome';
  else if (/Firefox\//i.test(ua)) browserName = 'Mozilla Firefox';
  else if (/Safari\//i.test(ua)) browserName = 'Apple Safari';

  return {
    userAgent: ua,
    platformOs,
    browserName,
    language: navigator.language || 'en-US',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi',
    screenResolution: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
  };
}

function formatRemainingCountdown(expiresAtIso: string | null): string {
  if (!expiresAtIso) return 'Unlimited Lifetime Access';
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (diffMs <= 0) return 'Expired';
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m remaining`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s remaining`;
  return `${mins}m ${secs}s remaining`;
}

export const WelcomeAccessModal: React.FC<WelcomeAccessModalProps> = ({
  existingUser,
  userToken,
  isOnline,
  blockReason,
  blockMessage,
  welcomeSpeechEnabled = true,
  isWelcomeSpeechPlaying = false,
  initialAccountTab = 'overview',
  autoSignInNextTime: autoSignInProp,
  onToggleAutoSignInNextTime,
  onToggleWelcomeSpeech,
  onReplayWelcomeSpeech,
  onStartGuidedTour,
  onOpenBusinessVideo,
  onOpenUserGuide,
  onOpenStartupWizard,
  onAccessGranted,
  onUserUpdated,
  onSignOut,
  onReturnToApp,
  onRefreshStatus,
  onOpenAdminPanel,
}) => {
  const isLoggedInView =
    Boolean(existingUser) &&
    !blockReason &&
    existingUser?.status !== 'banned' &&
    existingUser?.status !== 'expired';

  // Automatic sign-in next time preference (default true)
  const [autoSignInNextTime, setAutoSignInNextTime] = useState<boolean>(() => {
    if (typeof autoSignInProp === 'boolean') return autoSignInProp;
    try {
      return typeof window !== 'undefined'
        ? localStorage.getItem(AUTO_SIGNIN_STORAGE_KEY) !== 'false'
        : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (typeof autoSignInProp === 'boolean') {
      setAutoSignInNextTime(autoSignInProp);
    }
  }, [autoSignInProp]);

  const handleToggleAutoSignInPreference = (nextVal: boolean) => {
    setAutoSignInNextTime(nextVal);
    try {
      localStorage.setItem(AUTO_SIGNIN_STORAGE_KEY, nextVal ? 'true' : 'false');
    } catch {
      // Ignore storage error
    }
    onToggleAutoSignInNextTime?.(nextVal);
    screenReader.announce(
      nextVal
        ? 'Automatic sign-in on next SBraille launch turned ON.'
        : 'Automatic sign-in on next SBraille launch turned OFF.',
      'polite'
    );
  };

  // Auth tabs when logged out: 'login' | 'signup' | 'confirm-email' | 'forgot-password'
  const [authTab, setAuthTab] = useState<'login' | 'signup' | 'confirm-email' | 'forgot-password'>('login');
  // Logged-out top view switch: 'welcome' | 'downloads'
  const [welcomeView, setWelcomeView] = useState<'welcome' | 'downloads'>('welcome');
  // Mobile nav menu toggle for the unified 3-zone header
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  // Live installer build timestamp for the hero and Downloads views
  const { releaseInfo } = useLatestReleaseInfo(isOnline);
  // Signed-in account tabs: 'overview' | 'downloads' | 'edit-profile' | 'change-password' | 'upgrade-pro'
  const [accountTab, setAccountTab] = useState<SignedInAccountTab>(initialAccountTab);

  useEffect(() => {
    setAccountTab(initialAccountTab);
  }, [initialAccountTab]);

  const handleOpenDownloadsSection = () => {
    setMobileNavOpen(false);
    setErrorMsg('');
    setStatusMessage('');
    if (isLoggedInView && activeUser) {
      setAccountTab('downloads');
      screenReader.announce('Opened SBraille Downloads page with live build date and time.', 'polite');
    } else {
      setWelcomeView('downloads');
      screenReader.announce('Opened SBraille Downloads page with live build date and time.', 'polite');
    }
    window.setTimeout(() => {
      document.getElementById('sbraille-downloads-heading')?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  const handleOpenPlansSection = () => {
    setMobileNavOpen(false);
    setErrorMsg('');
    setStatusMessage('');
    if (isLoggedInView && activeUser) {
      setAccountTab('upgrade-pro');
      screenReader.announce('Opened SBraille Plans and Upgrade to Pro tab.', 'polite');
    } else {
      setWelcomeView('welcome');
      window.setTimeout(() => {
        document.getElementById('welcome-plans-section')?.scrollIntoView?.({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
      screenReader.announce('Jumped to SBraille Plans and Pricing.', 'polite');
    }
  };

  const handleOpenHomeSection = () => {
    setMobileNavOpen(false);
    setErrorMsg('');
    setStatusMessage('');
    if (isLoggedInView && activeUser) {
      setAccountTab('overview');
    } else {
      setWelcomeView('welcome');
    }
  };

  // Sign-In Form State (Never pre-filled)
  const [loginIdentifier, setLoginIdentifier] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);

  // Sign-Up Form State
  const [fullName, setFullName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [usernameCheckStatus, setUsernameCheckStatus] = useState<{
    checked: boolean;
    checking: boolean;
    available: boolean;
    message: string;
    suggestions: string[];
  }>({
    checked: false,
    checking: false,
    available: false,
    message: '',
    suggestions: [],
  });
  const [countryCode, setCountryCode] = useState<string>('+92');
  const [whatsappNumber, setWhatsappNumber] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showSignupPassword, setShowSignupPassword] = useState<boolean>(false);
  const [accountType, setAccountType] = useState<string>('Individual / Personal');
  const [organizationName, setOrganizationName] = useState<string>('');
  const [cityCountry, setCityCountry] = useState<string>('');
  const [messageForShahid, setMessageForShahid] = useState<string>('');

  // Math Captcha Challenge State
  const [challengeToken, setChallengeToken] = useState<string>('');
  const [challengeQuestion, setChallengeQuestion] = useState<string>('Loading security check...');
  const [challengeAnswer, setChallengeAnswer] = useState<string>('');
  const [challengeExpiresAt, setChallengeExpiresAt] = useState<number | null>(null);
  const [challengeLoadError, setChallengeLoadError] = useState<string>('');
  const [loadingChallenge, setLoadingChallenge] = useState<boolean>(false);

  // Forgot Password / Reset Password State
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [forgotIdentifier, setForgotIdentifier] = useState<string>('');
  const [forgotResetCode, setForgotResetCode] = useState<string>('');
  const [forgotNewPassword, setForgotNewPassword] = useState<string>('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState<string>('');
  const [showForgotPassword, setShowForgotPassword] = useState<boolean>(false);
  const [forgotEmailDelivered, setForgotEmailDelivered] = useState<boolean>(true);

  // Email Confirmation State
  const [pendingConfirmEmailOrUsername, setPendingConfirmEmailOrUsername] = useState<string>('');
  const [pendingConfirmFullName, setPendingConfirmFullName] = useState<string>('');
  const [verificationCodeInput, setVerificationCodeInput] = useState<string>('');
  const [verificationCodePreview, setVerificationCodePreview] = useState<string>('');

  // Signed-In Edit Profile State
  const [editFullName, setEditFullName] = useState<string>(existingUser?.fullName || '');
  const [editUsername, setEditUsername] = useState<string>(existingUser?.username || '');
  const [editCountryCode, setEditCountryCode] = useState<string>(existingUser?.countryCode || '+92');
  const [editWhatsappNumber, setEditWhatsappNumber] = useState<string>(existingUser?.whatsappNumber || '');
  const [editAccountType, setEditAccountType] = useState<string>(
    existingUser?.accountType || 'Individual / Personal'
  );
  const [editOrganizationName, setEditOrganizationName] = useState<string>(
    existingUser?.organizationName || ''
  );
  const [editCityCountry, setEditCityCountry] = useState<string>(existingUser?.cityCountry || '');
  const [editUsernameCheck, setEditUsernameCheck] = useState<{
    checked: boolean;
    checking: boolean;
    available: boolean;
    message: string;
  }>({
    checked: false,
    checking: false,
    available: true,
    message: '',
  });

  // Signed-In Change Password State
  const [currentPasswordInput, setCurrentPasswordInput] = useState<string>('');
  const [newPasswordInput, setNewPasswordInput] = useState<string>('');
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState<string>('');
  const [showChangePassword, setShowChangePassword] = useState<boolean>(false);

  // Signed-In Pro Upgrade Application State
  const [selectedUpgradePlanId, setSelectedUpgradePlanId] = useState<PaidPlanId>('personal-pro');
  const [requestedUpgradeSeats, setRequestedUpgradeSeats] = useState<number>(
    existingUser?.organizationMaxSeats && existingUser.organizationMaxSeats > 0
      ? existingUser.organizationMaxSeats
      : 1
  );
  const [proUpgradeMessage, setProUpgradeMessage] = useState<string>(
    existingUser?.proUpgradeMessage || ''
  );
  const [proUpgradeOrgName, setProUpgradeOrgName] = useState<string>(
    existingUser?.organizationName || ''
  );
  const [proUpgradeAccountType, setProUpgradeAccountType] = useState<string>(
    existingUser?.accountType || 'Individual / Personal'
  );

  // Admin Panel Toggle Switch on Signed-In Welcome Screen (OFF by default, visible on Admin account only)
  const [adminPanelToggleOn, setAdminPanelToggleOn] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [trialClaiming, setTrialClaiming] = useState<boolean>(false);
  const [trialFeedback, setTrialFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
    whatsappUrl?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [countdownText, setCountdownText] = useState<string>(() =>
    formatRemainingCountdown(existingUser?.accessExpiresAt || null)
  );

  const loginInputRef = useRef<HTMLInputElement>(null);
  const signupNameRef = useRef<HTMLInputElement>(null);
  const confirmCodeRef = useRef<HTMLInputElement>(null);
  const forgotIdentifierRef = useRef<HTMLInputElement>(null);
  const forgotCodeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (existingUser) {
      setEditFullName(
        (existingUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() || existingUser.fullName
      );
      setEditUsername(existingUser.username || '');
      setEditCountryCode(existingUser.countryCode || '+92');
      setEditWhatsappNumber(existingUser.whatsappNumber || '');
      setEditAccountType(existingUser.accountType || 'Individual / Personal');
      setEditOrganizationName(existingUser.organizationName || '');
      setEditCityCountry(existingUser.cityCountry || '');
      setProUpgradeMessage(existingUser.proUpgradeMessage || '');
      setProUpgradeOrgName(existingUser.organizationName || '');
      setProUpgradeAccountType(existingUser.accountType || 'Individual / Personal');
    }
  }, [existingUser]);

  const applyServerChallenge = useCallback(
    (payload: { challengeToken?: string; questionText?: string; question?: string; expiresAt?: number } | null | undefined, announce = false) => {
      const q = payload?.questionText || payload?.question || '';
      if (payload?.challengeToken && q) {
        setChallengeToken(payload.challengeToken);
        setChallengeQuestion(q);
        setChallengeAnswer('');
        setChallengeExpiresAt(
          typeof payload.expiresAt === 'number' && Number.isFinite(payload.expiresAt)
            ? payload.expiresAt
            : Date.now() + 60 * 60 * 1000
        );
        setChallengeLoadError('');
        if (announce) {
          screenReader.announce(`New security check loaded: ${q}`, 'polite');
        }
        return true;
      }
      return false;
    },
    []
  );

  const loadMathChallenge = useCallback(
    async (announce = false) => {
      setLoadingChallenge(true);
      setChallengeLoadError('');
      try {
        const res = await fetch('/api/user/math-challenge', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (res.ok && applyServerChallenge(data, announce)) {
          return;
        }
        setChallengeToken('');
        setChallengeExpiresAt(null);
        const msg = 'Could not load a new security check from the server. Please press Refresh to try again.';
        setChallengeQuestion('Security check unavailable');
        setChallengeLoadError(msg);
        if (announce) screenReader.announce(msg, 'assertive');
      } catch {
        setChallengeToken('');
        setChallengeExpiresAt(null);
        const msg = 'Unable to reach the server for a security check. Check your connection and press Refresh.';
        setChallengeQuestion('Security check unavailable');
        setChallengeLoadError(msg);
        if (announce) screenReader.announce(msg, 'assertive');
      } finally {
        setLoadingChallenge(false);
      }
    },
    [applyServerChallenge]
  );

  useEffect(() => {
    const needsChallenge =
      !isLoggedInView &&
      (authTab === 'signup' || (authTab === 'forgot-password' && forgotStep === 'request'));
    if (needsChallenge && !challengeToken && !loadingChallenge && !challengeLoadError) {
      void loadMathChallenge(false);
    }
  }, [isLoggedInView, authTab, forgotStep, challengeToken, loadingChallenge, challengeLoadError, loadMathChallenge]);

  // Automatically refresh the math security check before it expires so users never hit an expired challenge mid-form
  useEffect(() => {
    const needsChallenge =
      !isLoggedInView &&
      (authTab === 'signup' || (authTab === 'forgot-password' && forgotStep === 'request'));
    if (!needsChallenge || !challengeExpiresAt) return;
    const msLeft = challengeExpiresAt - Date.now() - 30_000;
    const delay = Math.max(1000, msLeft);
    const timer = window.setTimeout(() => {
      void loadMathChallenge(true);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isLoggedInView, authTab, forgotStep, challengeExpiresAt, loadMathChallenge]);

  useEffect(() => {
    if (isLoggedInView) return;
    const t = window.setTimeout(() => {
      if (authTab === 'login') loginInputRef.current?.focus();
      else if (authTab === 'signup') signupNameRef.current?.focus();
      else if (authTab === 'confirm-email') confirmCodeRef.current?.focus();
      else if (authTab === 'forgot-password') {
        if (forgotStep === 'reset') forgotCodeRef.current?.focus();
        else forgotIdentifierRef.current?.focus();
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, [isLoggedInView, authTab, forgotStep]);

  useEffect(() => {
    if (!existingUser?.accessExpiresAt) {
      setCountdownText('Unlimited Lifetime Access');
      return;
    }
    const timer = window.setInterval(() => {
      setCountdownText(formatRemainingCountdown(existingUser.accessExpiresAt));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [existingUser?.accessExpiresAt]);

  const handleCheckUsername = async (rawValue?: string, forEditProfile = false) => {
    const candidate = (rawValue !== undefined ? rawValue : forEditProfile ? editUsername : username)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '');
    if (forEditProfile) {
      setEditUsername(candidate);
      if (existingUser && candidate === (existingUser.username || '').toLowerCase()) {
        setEditUsernameCheck({
          checked: true,
          checking: false,
          available: true,
          message: `This is your current username (@${candidate}).`,
        });
        return;
      }
    } else {
      setUsername(candidate);
    }

    if (candidate.length < 3) {
      const msg = 'Username must be at least 3 characters (letters, numbers, dots, or underscores).';
      if (forEditProfile) {
        setEditUsernameCheck({ checked: true, checking: false, available: false, message: msg });
      } else {
        setUsernameCheckStatus({
          checked: true,
          checking: false,
          available: false,
          message: msg,
          suggestions: [],
        });
      }
      screenReader.announce('Username must be at least 3 characters.', 'assertive');
      return;
    }

    if (forEditProfile) {
      setEditUsernameCheck((prev) => ({ ...prev, checking: true, message: 'Checking...' }));
    } else {
      setUsernameCheckStatus((prev) => ({
        ...prev,
        checking: true,
        message: 'Checking username availability...',
      }));
    }

    try {
      const res = await fetch(`/api/user/check-username?username=${encodeURIComponent(candidate)}`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      const avail = Boolean(data.available);
      const msg =
        data.message ||
        (avail ? `Username "${candidate}" is available!` : `Username "${candidate}" is already taken.`);
      if (forEditProfile) {
        setEditUsernameCheck({
          checked: true,
          checking: false,
          available: avail,
          message: msg,
        });
      } else {
        setUsernameCheckStatus({
          checked: true,
          checking: false,
          available: avail,
          message: msg,
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        });
      }
      screenReader.announce(msg, 'polite');
    } catch {
      const msg = 'Could not reach server to check username right now.';
      if (forEditProfile) {
        setEditUsernameCheck({ checked: true, checking: false, available: false, message: msg });
      } else {
        setUsernameCheckStatus({
          checked: true,
          checking: false,
          available: false,
          message: msg,
          suggestions: [],
        });
      }
    }
  };

  const getCombinedCachedAccountVault = (): RegisteredSBrailleUser[] => {
    const combined: RegisteredSBrailleUser[] = [];
    for (const key of ['sbraille_v1_admin_users_vault', 'sbraille_v1_local_accounts_vault']) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (const item of parsed) {
              if (item && typeof item === 'object') {
                combined.push(item as RegisteredSBrailleUser);
              }
            }
          }
        }
      } catch {
        // Ignore storage error
      }
    }
    return combined;
  };

  const upsertLocalAccountVault = (backupUser: unknown) => {
    if (!backupUser || typeof backupUser !== 'object') return;
    const candidate = backupUser as RegisteredSBrailleUser;
    if (!candidate.id && !candidate.email && !candidate.username) return;
    try {
      const raw = localStorage.getItem('sbraille_v1_local_accounts_vault');
      const parsed = raw ? JSON.parse(raw) : [];
      const list: RegisteredSBrailleUser[] = Array.isArray(parsed) ? parsed : [];
      const next = [
        candidate,
        ...list.filter(
          (u) =>
            u &&
            u.id !== candidate.id &&
            (!u.email || !candidate.email || u.email.toLowerCase() !== candidate.email.toLowerCase())
        ),
      ].slice(0, 50);
      localStorage.setItem('sbraille_v1_local_accounts_vault', JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  };

  const handleUsernamePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMessage('');

    const cleanId = loginIdentifier.trim();
    if (!cleanId || !loginPassword) {
      const msg = 'Please enter both your Username (or E-Mail) and your Password.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usernameOrEmail: cleanId,
          password: loginPassword,
          deviceInfo: collectClientDeviceInfo(),
          cachedAccountVault: getCombinedCachedAccountVault(),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 403 && data.requiresEmailConfirmation) {
        setPendingConfirmEmailOrUsername(data.email || data.username || cleanId);
        setPendingConfirmFullName(data.fullName || '');
        if (data.verificationCodePreview) {
          setVerificationCodePreview(String(data.verificationCodePreview));
        }
        setAuthTab('confirm-email');
        const msg =
          data.error ||
          'Please enter the 6-digit confirmation code sent to your email to activate your Personal Account.';
        setStatusMessage(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }

      if (!res.ok || !data.user || !data.userToken) {
        const msg =
          data.error ||
          'Invalid username or password. Please verify your credentials or create a free Personal Account.';
        setErrorMsg(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }

      if (data.vaultBackupUser) {
        upsertLocalAccountVault(data.vaultBackupUser);
      }

      if (data.adminToken && data.user?.isMasterAccount) {
        try {
          sessionStorage.setItem(
            'sbraille_admin_session_v1',
            JSON.stringify({
              token: data.adminToken,
              username: data.adminUsername || data.user.username || 'sbraille',
              expiresAt: data.adminExpiresAt || new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
            })
          );
        } catch {
          // Ignore storage error
        }
      }

      const displayFullName =
        (data.user.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() || data.user.fullName;
      setLoginPassword('');
      setStatusMessage(`Signed in as ${displayFullName} (@${data.user.username || cleanId}).`);
      screenReader.announce(
        `Signed in to SBraille as ${displayFullName}.`,
        'assertive'
      );
      if (data.licensePass) {
        storeSignedLicensePass(data.licensePass, data.licensePublicKey, data.serverTime);
      }
      onAccessGranted(
        data.user as RegisteredSBrailleUser,
        String(data.userToken),
        false,
        autoSignInNextTime
      );
    } catch {
      const msg = 'Unable to connect to the sign-in server. Please check your connection and try again.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMessage('');

    const cleanName = fullName.trim();
    const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    const cleanWa = whatsappNumber.replace(/[^\d]/g, '');
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      const msg = 'Please enter your full name.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (cleanUser.length < 3) {
      const msg = 'Please choose a username with at least 3 characters.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (cleanWa.length < 6) {
      const msg = 'Please enter a valid WhatsApp phone number.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const msg = 'Please enter a valid email address.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (password !== confirmPassword) {
      const msg = 'Password and Retype Password do not match.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (!challengeAnswer.trim()) {
      const msg = 'Please solve the mathematical security challenge.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: cleanName,
          username: cleanUser,
          countryCode,
          whatsappNumber: cleanWa,
          email: cleanEmail,
          password,
          confirmPassword,
          accountType,
          organizationName: organizationName.trim(),
          cityCountry: cityCountry.trim(),
          messageForShahid: messageForShahid.trim(),
          challengeToken,
          challengeAnswer: challengeAnswer.trim(),
          deviceInfo: collectClientDeviceInfo(),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data.error || 'Could not complete sign-up. Please review your entries.';
        setErrorMsg(msg);
        screenReader.announce(msg, 'assertive');
        if (data.newChallenge && applyServerChallenge(data.newChallenge, true)) {
          return;
        }
        if (data.captchaError || !challengeToken) {
          void loadMathChallenge(true);
        }
        return;
      }

      if (data.vaultBackupUser) {
        upsertLocalAccountVault(data.vaultBackupUser);
      }

      setPendingConfirmEmailOrUsername(data.email || cleanEmail);
      setPendingConfirmFullName(data.fullName || cleanName);
      if (data.verificationCodePreview) {
        setVerificationCodePreview(String(data.verificationCodePreview));
        setVerificationCodeInput(String(data.verificationCodePreview));
      } else {
        setVerificationCodePreview('');
        setVerificationCodeInput('');
      }
      setAuthTab('confirm-email');
      const msg = `We sent a 6-digit confirmation code to ${cleanEmail}. Enter the code below to confirm your email and activate your Personal Account.`;
      setStatusMessage(msg);
      screenReader.announce(msg, 'assertive');
    } catch {
      const msg = 'Network error while submitting sign-up form. Please try again.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMessage('');

    const cleanCode = verificationCodeInput.trim();
    if (!cleanCode) {
      const msg = 'Please enter your 6-digit email confirmation code.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/confirm-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailOrUsername: pendingConfirmEmailOrUsername || email || username,
          verificationCode: cleanCode,
          cachedAccountVault: getCombinedCachedAccountVault(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user || !data.userToken) {
        const msg = data.error || 'Invalid confirmation code. Please check the 6-digit code and try again.';
        setErrorMsg(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }

      if (data.vaultBackupUser) {
        upsertLocalAccountVault(data.vaultBackupUser);
      }

      const msg = `Email confirmed! Welcome to SBraille v1.0, ${data.user.fullName}. Your free lifetime Personal Account is now active.`;
      setStatusMessage(msg);
      screenReader.announce(msg, 'assertive');
      if (data.licensePass) {
        storeSignedLicensePass(data.licensePass, data.licensePublicKey, data.serverTime);
      }
      onAccessGranted(
        data.user as RegisteredSBrailleUser,
        String(data.userToken),
        true,
        autoSignInNextTime
      );
    } catch {
      const msg = 'Could not verify confirmation code right now. Please try again.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPasswordRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMessage('');

    const cleanId = forgotIdentifier.trim();
    if (!cleanId) {
      const msg = 'Please enter your registered Username or E-Mail address.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (!challengeToken || !challengeAnswer.trim()) {
      const msg = 'Please solve the mathematical security check below.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      if (!challengeToken) void loadMathChallenge(true);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailOrUsername: cleanId,
          challengeToken,
          challengeAnswer: challengeAnswer.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.newChallenge) {
        applyServerChallenge(data.newChallenge, false);
      }
      if (!res.ok) {
        const msg = data.error || 'Could not send reset code. Please check your details and try again.';
        setErrorMsg(msg);
        screenReader.announce(msg, 'assertive');
        if (data.captchaError && !data.newChallenge) {
          void loadMathChallenge(true);
        }
        return;
      }
      setForgotEmailDelivered(data.emailConfigured !== false);
      setForgotStep('reset');
      setForgotResetCode('');
      const msg =
        data.message ||
        'If an account matches that email or username, we sent a 6-digit password reset code to its registered email address.';
      setStatusMessage(msg);
      screenReader.announce(msg, 'assertive');
    } catch {
      const msg = 'Unable to connect to the server. Please check your internet connection and try again.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMessage('');

    const cleanId = forgotIdentifier.trim();
    const cleanCode = forgotResetCode.replace(/[^0-9]/g, '').slice(0, 6);
    if (!cleanId || cleanCode.length !== 6) {
      const msg = 'Please enter the 6-digit reset code sent to your email.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (forgotNewPassword.length < 6) {
      const msg = 'Your new password must be at least 6 characters long.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      const msg = 'New Password and Confirm Password do not match.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailOrUsername: cleanId,
          resetCode: cleanCode,
          newPassword: forgotNewPassword,
          confirmPassword: forgotConfirmPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || 'Could not reset password. Please check your code and try again.';
        setErrorMsg(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }
      setLoginIdentifier(cleanId);
      setLoginPassword('');
      setForgotResetCode('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setForgotStep('request');
      setAuthTab('login');
      const msg = data.message || 'Your password has been reset successfully. Please sign in with your new password.';
      setStatusMessage(msg);
      screenReader.announce(msg, 'assertive');
    } catch {
      const msg = 'Unable to connect to the server while resetting password. Please try again.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendConfirmationCode = async () => {
    setErrorMsg('');
    setStatusMessage('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/user/resend-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailOrUsername: pendingConfirmEmailOrUsername || email || username,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not resend confirmation code.');
        return;
      }
      if (data.verificationCodePreview) {
        setVerificationCodePreview(String(data.verificationCodePreview));
        setVerificationCodeInput(String(data.verificationCodePreview));
      }
      const msg = `A fresh 6-digit confirmation code has been sent to ${data.email || pendingConfirmEmailOrUsername}.`;
      setStatusMessage(msg);
      screenReader.announce(msg, 'polite');
    } catch {
      setErrorMsg('Failed to resend confirmation code.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStoredUserToken = (): string => {
    if (userToken) return userToken;
    try {
      const raw = localStorage.getItem('sbraille_v1_registered_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        return parsed?.userToken || '';
      }
    } catch {
      // Ignore storage error
    }
    return '';
  };

  const handleSaveProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingUser) return;
    setErrorMsg('');
    setStatusMessage('');

    const activeToken = getStoredUserToken();
    if (!activeToken) {
      setErrorMsg('Session token missing. Please sign in again.');
      return;
    }

    if (editFullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (editUsername.trim().length < 3) {
      setErrorMsg('Username must be at least 3 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userToken: activeToken,
          cachedUser: existingUser,
          fullName: editFullName.trim(),
          username: editUsername.trim().toLowerCase(),
          countryCode: editCountryCode,
          whatsappNumber: editWhatsappNumber.trim(),
          accountType: editAccountType,
          organizationName: editOrganizationName.trim(),
          cityCountry: editCityCountry.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        const msg = data.error || 'Could not update your profile. Please check your entries.';
        setErrorMsg(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }

      onUserUpdated?.(data.user as RegisteredSBrailleUser);
      await onRefreshStatus();
      const msg = 'Your account profile details have been updated and saved.';
      setStatusMessage(msg);
      screenReader.announce(msg, 'assertive');
    } catch {
      const msg = 'Could not connect to server to update your profile.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingUser) return;
    setErrorMsg('');
    setStatusMessage('');

    const activeToken = getStoredUserToken();
    if (!activeToken) {
      setErrorMsg('Session token missing. Please sign in again.');
      return;
    }

    if (!currentPasswordInput || !newPasswordInput) {
      setErrorMsg('Please enter both your current password and your new password.');
      return;
    }
    if (newPasswordInput.length < 6) {
      setErrorMsg('Your new password must be at least 6 characters long.');
      return;
    }
    if (newPasswordInput !== confirmNewPasswordInput) {
      setErrorMsg('New password and confirmation password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userToken: activeToken,
          cachedUser: existingUser,
          currentPassword: currentPasswordInput,
          newPassword: newPasswordInput,
          confirmPassword: confirmNewPasswordInput,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || 'Could not change your password. Please verify your current password.';
        setErrorMsg(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }

      if (data.vaultBackupUser) {
        upsertLocalAccountVault(data.vaultBackupUser);
      }

      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmNewPasswordInput('');
      const msg = 'Your SBraille password has been changed successfully.';
      setStatusMessage(msg);
      screenReader.announce(msg, 'assertive');
    } catch {
      const msg = 'Network error while updating your password.';
      setErrorMsg(msg);
      screenReader.announce(msg, 'assertive');
    } finally {
      setSubmitting(false);
    }
  };

  const getMappedOrgPlanFromSelection = (planId: PaidPlanId): InstitutionalLicensePlan | undefined => {
    const annual = ANNUAL_PRO_PLANS.find((p) => p.id === planId);
    if (annual) return annual.defaultAdminLicensePlan;
    if (planId === 'pay-as-you-go') return 'Pay-As-You-Go Book Conversion';
    if (planId === 'international-quote') return 'International Custom Quote';
    return undefined;
  };

  const handleSelectPlanInUpgradeTab = (planId: PaidPlanId, seats?: number) => {
    setSelectedUpgradePlanId(planId);
    if (typeof seats === 'number' && seats >= 1) {
      setRequestedUpgradeSeats(seats);
    }
    const annual = ANNUAL_PRO_PLANS.find((p) => p.id === planId);
    if (annual) {
      setProUpgradeAccountType(annual.defaultAdminAccountType);
    }
    screenReader.announce(`Selected ${getPlanDisplayLabelById(planId)}.`, 'polite');
  };

  const handleApplyForProUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingUser) return;
    setErrorMsg('');
    setStatusMessage('');
    setSubmitting(true);
    try {
      const activeToken = userToken || getStoredUserToken();
      const requestedPlanLabel = getPlanDisplayLabelById(selectedUpgradePlanId);
      const mappedOrgPlan = getMappedOrgPlanFromSelection(selectedUpgradePlanId);
      const isAnnualPlan =
        selectedUpgradePlanId === 'personal-pro' ||
        selectedUpgradePlanId === 'ngo-plan' ||
        selectedUpgradePlanId === 'commercial-market';
      const seatsToSend = isAnnualPlan ? Math.max(1, requestedUpgradeSeats) : 1;
      const isOneDayTrial = selectedUpgradePlanId === 'trial-1-day';

      const res = await fetch('/api/user/apply-pro-upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userToken: activeToken,
          cachedUser: existingUser,
          proUpgradeMessage: proUpgradeMessage.trim(),
          organizationName: proUpgradeOrgName.trim(),
          accountType: proUpgradeAccountType,
          requestedPlanLabel,
          organizationPlan: mappedOrgPlan,
          requestedSeats: seatsToSend,
          claimOneDayTrial: isOneDayTrial,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        if (data.user) {
          onUserUpdated?.(data.user as RegisteredSBrailleUser);
        }
        const msg = data.error || 'Could not submit your Pro upgrade request.';
        setErrorMsg(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }
      onUserUpdated?.(data.user as RegisteredSBrailleUser);
      await onRefreshStatus();
      if (data.trialActivated) {
        const msg =
          data.message ||
          'Your one-time complimentary 1-Day Full Pro Trial is now active for 24 hours!';
        setTrialFeedback({
          tone: 'success',
          text: msg,
          whatsappUrl:
            typeof data.whatsappUrl === 'string'
              ? data.whatsappUrl
              : buildOneDayTrialWhatsappUrl(data.user as RegisteredSBrailleUser, true),
        });
        setStatusMessage(msg);
        screenReader.announce(msg, 'assertive');
        return;
      }
      const msg = `Thank you! Your request for "${requestedPlanLabel}" has been received by the SBraille Team. Next, send your username (@${existingUser.username || 'user'}) and chosen plan on WhatsApp (+92 300 5155202) to receive payment account details, share your receipt, and have your plan approved.`;
      setStatusMessage(msg);
      screenReader.announce(msg, 'assertive');
    } catch {
      setErrorMsg('Could not submit Pro upgrade request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleActivateOneDayTrialNow = async () => {
    if (!existingUser) return;
    const activeToken = userToken || getStoredUserToken();
    setTrialClaiming(true);
    setTrialFeedback(null);
    setErrorMsg('');
    try {
      const result = await claimOneDayWhatsappTrial(activeToken);
      if (result.user) {
        onUserUpdated?.(result.user);
      }
      if (result.ok) {
        const msg =
          result.message ||
          'Your one-time complimentary 1-Day Full Pro Trial is now active for 24 hours!';
        setTrialFeedback({
          tone: 'success',
          text: `${msg} You can also open your pre-filled WhatsApp message below to say hello to Shahid.`,
          whatsappUrl:
            result.whatsappUrl ||
            buildOneDayTrialWhatsappUrl(result.user || existingUser, true),
        });
        setStatusMessage(msg);
        screenReader.announce(msg, 'assertive');
      } else {
        const err =
          result.error ||
          'We could not activate your 1-day Pro trial right now. Please try again.';
        setTrialFeedback({ tone: 'error', text: err });
        setErrorMsg(err);
        screenReader.announce(err, 'assertive');
      }
    } finally {
      setTrialClaiming(false);
    }
  };

  const handleRefreshClick = async () => {
    setRefreshing(true);
    setErrorMsg('');
    try {
      await onRefreshStatus();
      screenReader.announce('Refreshed your SBraille account status from server.', 'polite');
    } finally {
      setRefreshing(false);
    }
  };

  const activeUser = existingUser;
  const cleanActiveUserFullName = activeUser
    ? (activeUser.fullName || '').replace(/\s*\(Master User\)\s*/gi, '').trim() || activeUser.fullName
    : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sbraille-welcome-modal-title"
      aria-describedby="sbraille-welcome-modal-desc"
    >
      <div className="w-full max-w-6xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Unified 3-Zone Top Header matching sbraille.github.io */}
        <header className="sticky top-0 z-20 bg-slate-950/95 backdrop-blur-md border-b border-slate-800">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            {/* Zone 1: Brand */}
            <button
              type="button"
              onClick={handleOpenHomeSection}
              className="flex items-center gap-2.5 text-left shrink-0 min-h-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg px-1"
            >
              <span
                className="w-9 h-9 rounded-lg bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300 font-extrabold text-lg shrink-0"
                aria-hidden="true"
              >
                ⠿
              </span>
              <span className="flex flex-col leading-tight">
                <span
                  id="sbraille-welcome-modal-title"
                  className="text-base sm:text-lg font-extrabold text-white tracking-tight font-display"
                >
                  SBraille
                </span>
                <span className="text-[11px] font-medium text-slate-400 tabular-nums whitespace-nowrap">
                  Version 1.0 · {isOnline ? 'Online' : 'Offline Ready'}
                </span>
              </span>
            </button>

            {/* Zone 2: Clean Primary Navigation (mirrors sbraille.github.io) */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1"
            >
              <button
                type="button"
                onClick={handleOpenHomeSection}
                aria-current={
                  isLoggedInView
                    ? accountTab === 'overview'
                      ? 'page'
                      : undefined
                    : welcomeView === 'welcome'
                    ? 'page'
                    : undefined
                }
                className={`px-3 py-2 rounded-lg text-sm font-semibold min-h-[40px] transition cursor-pointer whitespace-nowrap ${
                  (isLoggedInView ? accountTab === 'overview' : welcomeView === 'welcome')
                    ? 'text-amber-300 bg-slate-900'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900/70'
                }`}
              >
                {isLoggedInView ? 'Account' : 'Home'}
              </button>
              <button
                type="button"
                onClick={handleOpenDownloadsSection}
                aria-current={
                  isLoggedInView
                    ? accountTab === 'downloads'
                      ? 'page'
                      : undefined
                    : welcomeView === 'downloads'
                    ? 'page'
                    : undefined
                }
                className={`px-3 py-2 rounded-lg text-sm font-semibold min-h-[40px] transition cursor-pointer whitespace-nowrap ${
                  (isLoggedInView ? accountTab === 'downloads' : welcomeView === 'downloads')
                    ? 'text-amber-300 bg-slate-900'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900/70'
                }`}
              >
                Downloads
              </button>
              <button
                type="button"
                onClick={handleOpenPlansSection}
                aria-current={isLoggedInView && accountTab === 'upgrade-pro' ? 'page' : undefined}
                className={`px-3 py-2 rounded-lg text-sm font-semibold min-h-[40px] transition cursor-pointer whitespace-nowrap ${
                  isLoggedInView && accountTab === 'upgrade-pro'
                    ? 'text-amber-300 bg-slate-900'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900/70'
                }`}
              >
                Plans
              </button>
              {onOpenUserGuide && (
                <button
                  type="button"
                  onClick={() => onOpenUserGuide('introduction')}
                  className="px-3 py-2 rounded-lg text-sm font-semibold min-h-[40px] text-slate-300 hover:text-white hover:bg-slate-900/70 transition cursor-pointer whitespace-nowrap"
                >
                  User Guide
                </button>
              )}
              <a
                href={SBRAILLE_WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-lg text-sm font-semibold min-h-[40px] text-slate-300 hover:text-white hover:bg-slate-900/70 transition inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Website</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              </a>
            </nav>

            {/* Zone 3: Voice Controls + Primary Action / Mobile Menu */}
            <div className="flex items-center gap-2 shrink-0">
              {onReplayWelcomeSpeech && (
                <button
                  type="button"
                  onClick={onReplayWelcomeSpeech}
                  aria-pressed={isWelcomeSpeechPlaying}
                  className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold min-h-[40px] transition cursor-pointer whitespace-nowrap ${
                    isWelcomeSpeechPlaying
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  {isWelcomeSpeechPlaying ? (
                    <>
                      <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current text-amber-300 shrink-0" aria-hidden="true" />
                      <span>Voice</span>
                    </>
                  )}
                </button>
              )}

              {onToggleWelcomeSpeech && (
                <button
                  type="button"
                  onClick={onToggleWelcomeSpeech}
                  aria-pressed={welcomeSpeechEnabled}
                  aria-label={`Automatic launch welcome voice: ${welcomeSpeechEnabled ? 'ON' : 'OFF'}`}
                  title="Toggle automatic spoken greeting on app launch"
                  className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-semibold min-h-[40px] transition cursor-pointer whitespace-nowrap ${
                    welcomeSpeechEnabled
                      ? 'bg-slate-900 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  {welcomeSpeechEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{welcomeSpeechEnabled ? 'ON' : 'OFF'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleOpenDownloadsSection}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold min-h-[40px] transition cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Installers</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                aria-expanded={mobileNavOpen}
                aria-controls="welcome-mobile-nav"
                aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="lg:hidden inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold min-h-[44px] min-w-[44px] cursor-pointer"
              >
                {mobileNavOpen ? (
                  <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Menu</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Navigation Drawer */}
          {mobileNavOpen && (
            <nav
              id="welcome-mobile-nav"
              aria-label="Mobile navigation"
              className="lg:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-2"
            >
              <button
                type="button"
                onClick={handleOpenHomeSection}
                className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-sm font-semibold text-white min-h-[44px] cursor-pointer"
              >
                {isLoggedInView ? 'Account Overview' : 'Home & Sign In'}
              </button>
              <button
                type="button"
                onClick={handleOpenDownloadsSection}
                className="px-4 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-left text-sm font-extrabold text-slate-950 min-h-[44px] cursor-pointer"
              >
                Downloads &amp; Installers
              </button>
              <button
                type="button"
                onClick={handleOpenPlansSection}
                className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-sm font-semibold text-white min-h-[44px] cursor-pointer"
              >
                Plans &amp; Pricing
              </button>
              {onOpenUserGuide && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onOpenUserGuide('introduction');
                  }}
                  className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-sm font-semibold text-white min-h-[44px] cursor-pointer"
                >
                  User Guide &amp; 372 Charts
                </button>
              )}
              <a
                href={SBRAILLE_WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-sm font-semibold text-sky-300 min-h-[44px] inline-flex items-center justify-between"
              >
                <span>sbraille.github.io</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
              {onReplayWelcomeSpeech && (
                <button
                  type="button"
                  onClick={onReplayWelcomeSpeech}
                  className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-sm font-semibold text-amber-300 min-h-[44px] cursor-pointer"
                >
                  {isWelcomeSpeechPlaying ? 'Stop Welcome Voice' : 'Play Welcome Voice'}
                </button>
              )}
            </nav>
          )}
        </header>

        {/* Access Block / Expiry Notice Banner */}
        {(blockReason || existingUser?.status === 'banned' || existingUser?.status === 'expired') && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 mt-4 p-4 rounded-xl bg-rose-950/80 border border-rose-500 text-rose-100 flex items-start gap-3"
          >
            {blockReason === 'banned' || existingUser?.status === 'banned' ? (
              <Ban className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 text-xs sm:text-sm">
              <div className="font-bold text-white">
                {blockReason === 'banned' || existingUser?.status === 'banned'
                  ? 'Account Access Temporarily Paused'
                  : blockReason === 'expired' || existingUser?.status === 'expired'
                  ? 'Access Period Concluded'
                  : 'Session Update Required'}
              </div>
              <p className="text-rose-200 leading-relaxed">
                {blockMessage ||
                  existingUser?.banReason ||
                  'Please sign in with your username and password or message Shahid Sohail Zafar on WhatsApp (+92 300 5155202).'}
              </p>
            </div>
          </div>
        )}

        {/* Global Feedback Messages */}
        {(errorMsg || statusMessage) && (
          <div className="mx-4 sm:mx-6 mt-4 space-y-2">
            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-950/90 border border-rose-500/80 text-rose-100 text-xs sm:text-sm flex items-center gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            {statusMessage && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/70 text-emerald-100 text-xs sm:text-sm flex items-center gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}
          </div>
        )}

        <div className="p-4 sm:p-6">
          {/* ===================================================================== */}
          {/* VIEW A: LOGGED-IN ACCOUNT HUB (Overview, Edit Profile, Password, Pro) */}
          {/* ===================================================================== */}
          {isLoggedInView && activeUser ? (
            <div className="space-y-5">
              {/* Top Workspace Launch Bar */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-extrabold border ${
                        activeUser.profileId === 'full-access'
                          ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                          : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {activeUser.profileId === 'full-access'
                        ? 'Full Pro Edition'
                        : activeUser.profileId === 'personal-free'
                        ? 'Expanded Personal Edition'
                        : 'Personal Edition (Free Forever)'}
                    </span>
                    <span className="text-xs font-mono text-slate-300 tabular-nums">
                      {countdownText}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-white">
                    Welcome back, {cleanActiveUserFullName}{' '}
                    <span className="text-amber-300 font-mono text-base">
                      (@{activeUser.username || 'user'})
                    </span>
                  </h2>
                  <p
                    id="sbraille-welcome-modal-desc"
                    className="text-xs text-slate-300"
                  >
                    Your Braille workspace is ready. Enter your workspace below or manage your profile, password, and Pro upgrade options in the tabs underneath.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {onReturnToApp && (
                    <button
                      type="button"
                      onClick={onReturnToApp}
                      className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition cursor-pointer"
                    >
                      <span>Open SBraille Workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  {/* Admin Control Panel Toggle Switch — Visible ONLY on Master/Admin Account (sbraille), OFF by default */}
                  {activeUser.isMasterAccount && onOpenAdminPanel && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={adminPanelToggleOn}
                      onClick={() => {
                        const next = !adminPanelToggleOn;
                        setAdminPanelToggleOn(next);
                        if (next) {
                          screenReader.announce('Admin Control Panel toggled ON. Opening Admin Panel.', 'assertive');
                          onOpenAdminPanel();
                        } else {
                          screenReader.announce('Admin Control Panel toggled OFF.', 'polite');
                        }
                      }}
                      className={`px-3.5 py-2.5 rounded-xl border font-extrabold text-xs flex items-center gap-2 transition cursor-pointer ${
                        adminPanelToggleOn
                          ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg'
                          : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-amber-400/50'
                      }`}
                    >
                      <span
                        className={`w-7 h-4 rounded-full p-0.5 flex items-center transition ${
                          adminPanelToggleOn ? 'bg-slate-950 justify-end' : 'bg-slate-700 justify-start'
                        }`}
                      >
                        <span
                          className={`w-3 h-3 rounded-full ${
                            adminPanelToggleOn ? 'bg-amber-400' : 'bg-slate-300'
                          }`}
                        />
                      </span>
                      <span>Admin Panel: {adminPanelToggleOn ? 'ON' : 'OFF'}</span>
                    </button>
                  )}

                  {onSignOut && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-500/60 text-slate-300 hover:text-rose-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Signed-In Account Navigation Tabs (5 Clear Options: Overview, Downloads, Edit Profile, Change Password, Upgrade to Pro) */}
              <div
                role="tablist"
                aria-label="Account Settings, Downloads and Transcriber Options"
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 p-1.5 rounded-xl bg-slate-950 border border-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={accountTab === 'overview'}
                  onClick={() => {
                    setAccountTab('overview');
                    setErrorMsg('');
                    setStatusMessage('');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[42px] transition cursor-pointer ${
                    accountTab === 'overview'
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Overview</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={accountTab === 'downloads'}
                  onClick={() => {
                    setAccountTab('downloads');
                    setErrorMsg('');
                    setStatusMessage('');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[42px] transition cursor-pointer ${
                    accountTab === 'downloads'
                      ? 'bg-sky-400 text-slate-950 shadow'
                      : 'text-sky-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Downloads</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={accountTab === 'edit-profile'}
                  onClick={() => {
                    setAccountTab('edit-profile');
                    setErrorMsg('');
                    setStatusMessage('');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[42px] transition cursor-pointer ${
                    accountTab === 'edit-profile'
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <UserCog className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Edit Profile</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={accountTab === 'change-password'}
                  onClick={() => {
                    setAccountTab('change-password');
                    setErrorMsg('');
                    setStatusMessage('');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[42px] transition cursor-pointer ${
                    accountTab === 'change-password'
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Change Password</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={accountTab === 'upgrade-pro'}
                  onClick={() => {
                    setAccountTab('upgrade-pro');
                    setErrorMsg('');
                    setStatusMessage('');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[42px] transition cursor-pointer ${
                    accountTab === 'upgrade-pro'
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'text-emerald-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Plans &amp; Pro</span>
                </button>
              </div>

              {/* TAB: NATIVE DOWNLOADS & INSTALLERS (LIVE BUILD DATE & TIME) */}
              {accountTab === 'downloads' && (
                <NativeDownloadsPanel
                  isOnline={isOnline}
                  showBackButton
                  backLabel="Back to Account Overview"
                  onBack={() => setAccountTab('overview')}
                  onOpenUserGuide={onOpenUserGuide}
                />
              )}

              {/* TAB 1: TRANSCRIBER OVERVIEW & SIGN-IN PREFERENCES */}
              {accountTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>What Is Included in Your Account</span>
                      </h3>
                      <button
                        type="button"
                        onClick={handleRefreshClick}
                        disabled={refreshing}
                        className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                        <span>{refreshing ? 'Refreshing...' : 'Refresh Account'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80">
                        <div className="text-slate-400">Languages &amp; Braille Tables</div>
                        <div className="text-white font-bold mt-0.5 tabular-nums">
                          180+ World Languages · 372 Tables
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80">
                        <div className="text-slate-400">6-Key Manual Perkins Typing</div>
                        <div className="text-emerald-300 font-bold mt-0.5">
                          Unlimited Pages Anytime
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80">
                        <div className="text-slate-400">Imported Document Save &amp; Emboss</div>
                        <div className="text-white font-bold mt-0.5 tabular-nums">
                          {activeUser.features.allowMultiPageBatchExport &&
                          activeUser.limits.maxPagesPerDocument > 1
                            ? `Up to ${activeUser.limits.maxPagesPerDocument} Pages Together`
                            : 'Any 1 Page at a Time (Unlimited Daily Use)'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80">
                        <div className="text-slate-400">Braille Displays &amp; 260 Embossers</div>
                        <div className="text-white font-bold mt-0.5 tabular-nums">
                          Up to {activeUser.limits.maxBrailleDisplayCells || 32} Cells · Clean Pages
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-extrabold text-white">
                          Sign in automatically next time you open SBraille
                        </div>
                        <p className="text-[11px] text-slate-400">
                          When turned on, SBraille remembers you and opens straight into your Braille transcriber next time.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoSignInNextTime}
                        onClick={() => handleToggleAutoSignInPreference(!autoSignInNextTime)}
                        className={`px-3.5 py-2 rounded-xl border font-extrabold text-xs flex items-center gap-2 transition cursor-pointer ${
                          autoSignInNextTime
                            ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                            : 'bg-slate-950 border-slate-700 text-slate-400'
                        }`}
                      >
                        <span>Auto Sign-In: {autoSignInNextTime ? 'ON' : 'OFF'}</span>
                      </button>
                    </div>

                    {/* One-Time 1-Day Full Pro Trial via WhatsApp */}
                    {(() => {
                      const trialStatus = getOneDayTrialStatus(activeUser);
                      const trialExpiryIso =
                        activeUser.accessExpiresAt || activeUser.oneDayTrialExpiresAt;
                      const waUrl = buildOneDayTrialWhatsappUrl(
                        {
                          fullName: cleanActiveUserFullName,
                          username: activeUser.username,
                          email: activeUser.email,
                          expiresAt: trialExpiryIso,
                        },
                        trialStatus === 'active'
                      );

                      if (trialFeedback) {
                        return (
                          <div
                            role={trialFeedback.tone === 'error' ? 'alert' : 'status'}
                            className={`p-4 rounded-xl border text-xs space-y-2 ${
                              trialFeedback.tone === 'success'
                                ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-100'
                                : 'bg-rose-950/60 border-rose-500/60 text-rose-100'
                            }`}
                          >
                            <div className="font-bold">{trialFeedback.text}</div>
                            {trialFeedback.whatsappUrl && (
                              <a
                                href={trialFeedback.whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition"
                              >
                                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                                <span>Open WhatsApp ({SHAHID_WHATSAPP_DISPLAY})</span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              </a>
                            )}
                          </div>
                        );
                      }

                      if (trialStatus === 'eligible') {
                        return (
                          <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/55 via-slate-900 to-amber-950/35 border border-emerald-500/50 flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-0.5 max-w-md">
                              <div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                <span>One-Time Free 1-Day Full Pro Trial</span>
                              </div>
                              <p className="text-[11px] text-slate-200 leading-relaxed">
                                Unlock multi-page book export, custom Braille tables, Proofreading PDFs, and PEF export automatically for 24 hours via WhatsApp. Returns smoothly to your Free Personal Edition afterward.
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={trialClaiming}
                              onClick={() => void handleActivateOneDayTrialNow()}
                              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow cursor-pointer transition shrink-0"
                            >
                              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {trialClaiming
                                  ? 'Activating...'
                                  : 'Activate 1-Day Trial via WhatsApp'}
                              </span>
                            </button>
                          </div>
                        );
                      }

                      if (trialStatus === 'active') {
                        return (
                          <div className="p-4 rounded-xl bg-emerald-950/45 border border-emerald-500/50 flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>1-Day Full Pro Trial Is Active</span>
                              </div>
                              <p className="text-[11px] text-slate-200">
                                Every Pro feature is unlocked
                                {trialExpiryIso
                                  ? ` until ${new Date(trialExpiryIso).toLocaleString()}`
                                  : ''}
                                . After that, your account returns smoothly to Personal Edition.
                              </p>
                            </div>
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shrink-0 transition"
                            >
                              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                              <span>WhatsApp Shahid</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </div>
                        );
                      }

                      if (trialStatus === 'used') {
                        return (
                          <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                            <span>
                              Your one-time complimentary 1-Day Full Pro Trial has been used.
                            </span>
                            <button
                              type="button"
                              onClick={() => setAccountTab('upgrade-pro')}
                              className="text-amber-300 hover:text-amber-200 font-bold underline cursor-pointer"
                            >
                              View Pro Plans →
                            </button>
                          </div>
                        );
                      }

                      return null;
                    })()}
                  </div>

                  <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                        <User className="w-4 h-4 text-amber-400" />
                        <span>Account Profile Summary</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setAccountTab('edit-profile')}
                        className="text-xs font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                      >
                        Edit Profile →
                      </button>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between gap-2 py-1.5 border-b border-slate-800/60">
                        <span className="text-slate-400">Full Name</span>
                        <span className="text-white font-bold">{cleanActiveUserFullName}</span>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-slate-800/60">
                        <span className="text-slate-400">Username</span>
                        <span className="text-amber-300 font-mono font-bold">
                          @{activeUser.username || 'user'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-slate-800/60">
                        <span className="text-slate-400">E-Mail Address</span>
                        <span className="text-white font-semibold">{activeUser.email}</span>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-slate-800/60">
                        <span className="text-slate-400">WhatsApp Number</span>
                        <span className="text-white font-semibold tabular-nums">
                          {activeUser.fullWhatsapp}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-slate-800/60">
                        <span className="text-slate-400">Role &amp; Organization</span>
                        <span className="text-white font-semibold text-right">
                          {activeUser.organizationName || activeUser.accountType || 'Personal'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-slate-800/60">
                        <span className="text-slate-400">Assigned Plan / Tier</span>
                        <span className="text-emerald-300 font-semibold text-right">
                          {activeUser.organizationPlan
                            ? `${activeUser.organizationPlan}${
                                activeUser.organizationMaxSeats && activeUser.organizationMaxSeats > 1
                                  ? ` · ${activeUser.organizationMaxSeats} seats`
                                  : ''
                              }`
                            : activeUser.profileId === 'full-access'
                            ? 'Full Pro License'
                            : 'Personal Edition (Free Forever)'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {onOpenStartupWizard && (
                        <button
                          type="button"
                          onClick={onOpenStartupWizard}
                          className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <Sliders className="w-3.5 h-3.5 text-amber-400" />
                          <span>Run Setup Wizard</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAccountTab('change-password')}
                        className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-sky-300" />
                        <span>Change Password</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAccountTab('upgrade-pro')}
                        className="sm:col-span-2 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/50 text-emerald-300 font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>View Pro Plans, Extra Seats &amp; Book Conversion Rates</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: EDIT PROFILE */}
              {accountTab === 'edit-profile' && (
                <form
                  onSubmit={handleSaveProfileUpdate}
                  className="p-5 sm:p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-4"
                >
                  <div className="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                        <UserCog className="w-4 h-4 text-amber-400" />
                        <span>Edit Your SBraille Profile</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Update your name, username, WhatsApp contact, or organization details anytime.
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      Registered E-Mail: <strong className="text-white">{activeUser.email}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="edit-profile-fullname"
                        className="block text-xs font-bold text-slate-200 mb-1"
                      >
                        Full Name <span className="text-rose-400">*</span>
                      </label>
                      <input
                        id="edit-profile-fullname"
                        type="text"
                        required
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="edit-profile-username"
                        className="block text-xs font-bold text-slate-200 mb-1"
                      >
                        Username <span className="text-rose-400">*</span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="edit-profile-username"
                          type="text"
                          required
                          value={editUsername}
                          onChange={(e) => {
                            const cleaned = e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, '');
                            setEditUsername(cleaned);
                            setEditUsernameCheck((prev) => ({ ...prev, checked: false }));
                          }}
                          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCheckUsername(editUsername, true)}
                          disabled={editUsernameCheck.checking}
                          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span>{editUsernameCheck.checking ? '...' : 'Check'}</span>
                        </button>
                      </div>
                      {editUsernameCheck.checked && (
                        <div
                          className={`mt-1.5 text-xs font-semibold ${
                            editUsernameCheck.available ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {editUsernameCheck.message}
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="edit-profile-whatsapp"
                        className="block text-xs font-bold text-slate-200 mb-1"
                      >
                        WhatsApp Number <span className="text-rose-400">*</span>
                      </label>
                      <div className="flex gap-2">
                        <select
                          aria-label="Country Calling Code"
                          value={editCountryCode}
                          onChange={(e) => setEditCountryCode(e.target.value)}
                          className="w-32 px-2.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-semibold focus:outline-none focus:border-amber-400"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          id="edit-profile-whatsapp"
                          type="tel"
                          required
                          value={editWhatsappNumber}
                          onChange={(e) => setEditWhatsappNumber(e.target.value)}
                          className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="edit-profile-role"
                        className="block text-xs font-bold text-slate-200 mb-1"
                      >
                        Account Role
                      </label>
                      <select
                        id="edit-profile-role"
                        value={editAccountType}
                        onChange={(e) => setEditAccountType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                      >
                        {ACCOUNT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="edit-profile-org"
                        className="block text-xs font-bold text-slate-200 mb-1"
                      >
                        Organization / School / Institute
                      </label>
                      <input
                        id="edit-profile-org"
                        type="text"
                        value={editOrganizationName}
                        onChange={(e) => setEditOrganizationName(e.target.value)}
                        placeholder="Optional school, university, or Braille press..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="edit-profile-city"
                        className="block text-xs font-bold text-slate-200 mb-1"
                      >
                        City &amp; Country
                      </label>
                      <input
                        id="edit-profile-city"
                        type="text"
                        value={editCityCountry}
                        onChange={(e) => setEditCityCountry(e.target.value)}
                        placeholder="e.g. Lahore, Pakistan"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAccountTab('overview')}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{submitting ? 'Saving Profile...' : 'Save Profile Changes'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: CHANGE PASSWORD */}
              {accountTab === 'change-password' && (
                <form
                  onSubmit={handleChangePasswordSubmit}
                  className="p-5 sm:p-6 rounded-2xl bg-slate-950 border border-slate-800 max-w-2xl space-y-4"
                >
                  <div className="border-b border-slate-800 pb-3">
                    <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-amber-400" />
                      <span>Change Your SBraille Password</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Enter your current password and choose a new password (at least 6 characters).
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="change-pw-current"
                        className="block text-xs font-bold text-slate-200 mb-1"
                      >
                        Current Password <span className="text-rose-400">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <input
                          id="change-pw-current"
                          type={showChangePassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={currentPasswordInput}
                          onChange={(e) => setCurrentPasswordInput(e.target.value)}
                          placeholder="Enter your current password..."
                          className="w-full px-3.5 pr-10 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowChangePassword((v) => !v)}
                          aria-label={showChangePassword ? 'Hide passwords' : 'Show passwords'}
                          className="absolute right-3 text-slate-400 hover:text-white"
                        >
                          {showChangePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="change-pw-new"
                          className="block text-xs font-bold text-slate-200 mb-1"
                        >
                          New Password (Min 6 chars) <span className="text-rose-400">*</span>
                        </label>
                        <input
                          id="change-pw-new"
                          type={showChangePassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={newPasswordInput}
                          onChange={(e) => setNewPasswordInput(e.target.value)}
                          placeholder="Create new password..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="change-pw-confirm"
                          className="block text-xs font-bold text-slate-200 mb-1"
                        >
                          Retype New Password <span className="text-rose-400">*</span>
                        </label>
                        <input
                          id="change-pw-confirm"
                          type={showChangePassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={confirmNewPasswordInput}
                          onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                          placeholder="Retype new password..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAccountTab('overview')}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow transition cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>{submitting ? 'Updating Password...' : 'Update Password'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 4: OFFICIAL PAID PRO PLANS, PAY-AS-YOU-GO BOOK CONVERSION & 1-DAY TRIAL */}
              {accountTab === 'upgrade-pro' && (
                <div className="space-y-5">
                  <PricingPlansShowcase
                    variant="upgrade"
                    selectedPlanId={selectedUpgradePlanId}
                    totalSeats={requestedUpgradeSeats}
                    onSelectPlan={handleSelectPlanInUpgradeTab}
                    onChangeSeats={setRequestedUpgradeSeats}
                    userContext={{
                      fullName: cleanActiveUserFullName,
                      username: activeUser.username,
                      email: activeUser.email,
                    }}
                  />

                  {/* Interactive Application Form for Selected Plan or Complimentary 1-Day Pro Trial */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                      <div className="space-y-1 max-w-2xl">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                          <Award className="w-4 h-4" />
                          Apply for Your Selected Plan or 1-Day Free Pro Trial
                        </span>
                        <h3 className="text-base sm:text-lg font-extrabold text-white">
                          Send your plan request to the SBraille Team
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          To activate a Pro Plan, message us on WhatsApp with your username (<strong className="text-white">@{activeUser.username || 'user'}</strong>) and your chosen plan. Our <strong className="text-white">SBraille Team</strong> will share payment account details—once you make the payment and send your receipt, your Pro Plan will be approved and activated. You can also submit your request below for email confirmation.
                        </p>
                      </div>

                      {(() => {
                        const chosenLabel = getPlanDisplayLabelById(selectedUpgradePlanId);
                        const isAnnual =
                          selectedUpgradePlanId === 'personal-pro' ||
                          selectedUpgradePlanId === 'ngo-plan' ||
                          selectedUpgradePlanId === 'commercial-market';
                        const seatText = isAnnual
                          ? ` (${requestedUpgradeSeats} ${requestedUpgradeSeats === 1 ? 'seat' : 'seats'} — est. ${formatPkr(
                              calculateAnnualPlanPricing(selectedUpgradePlanId, requestedUpgradeSeats)
                                .firstYearTotalPkr
                            )})`
                          : '';
                        const trialStatus = getOneDayTrialStatus(activeUser);

                        if (selectedUpgradePlanId === 'trial-1-day' && trialStatus === 'eligible') {
                          return (
                            <button
                              type="button"
                              disabled={trialClaiming}
                              onClick={() => void handleActivateOneDayTrialNow()}
                              className="py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow transition shrink-0 cursor-pointer"
                            >
                              <MessageSquare className="w-4 h-4 shrink-0" />
                              <span>
                                {trialClaiming
                                  ? 'Activating 1-Day Trial...'
                                  : `Activate 1-Day Trial via WhatsApp (${SHAHID_WHATSAPP_DISPLAY})`}
                              </span>
                            </button>
                          );
                        }

                        return (
                          <a
                            href={buildWhatsappChatUrl(
                              `Assalam-o-Alaikum SBraille Team! My SBraille username is @${
                                activeUser.username || 'user'
                              } (${cleanActiveUserFullName}, Email: ${
                                activeUser.email
                              }). I would like to activate: ${chosenLabel}${seatText}. Please share the payment account details so I can make payment and send my receipt.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow transition shrink-0"
                          >
                            <MessageSquare className="w-4 h-4 shrink-0" />
                            <span>WhatsApp Username &amp; Plan ({SHAHID_WHATSAPP_DISPLAY})</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        );
                      })()}
                    </div>

                    {trialFeedback && (
                      <div
                        role={trialFeedback.tone === 'error' ? 'alert' : 'status'}
                        className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                          trialFeedback.tone === 'success'
                            ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-100'
                            : 'bg-rose-950/60 border-rose-500/60 text-rose-100'
                        }`}
                      >
                        <div className="font-bold">{trialFeedback.text}</div>
                        {trialFeedback.whatsappUrl && (
                          <a
                            href={trialFeedback.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition"
                          >
                            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                            <span>Open WhatsApp ({SHAHID_WHATSAPP_DISPLAY})</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        )}
                      </div>
                    )}

                    {(activeUser.proUpgradeStatus === 'pending' || Boolean(activeUser.proUpgradeRequestedAt)) && (
                      <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/50 text-xs text-amber-200 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <strong>Plan Request Received:</strong> Submitted on{' '}
                          {activeUser.proUpgradeRequestedAt
                            ? new Date(activeUser.proUpgradeRequestedAt).toLocaleString()
                            : 'recently'}
                          {activeUser.organizationPlan ? ` · Plan: ${activeUser.organizationPlan}` : ''}. Please WhatsApp your username and chosen plan above to receive payment account details and send your receipt for approval by the SBraille Team.
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleApplyForProUpgrade} className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="pro-upgrade-selected-plan"
                            className="block text-xs font-bold text-slate-300 mb-1"
                          >
                            Selected Plan / Service
                          </label>
                          <select
                            id="pro-upgrade-selected-plan"
                            value={selectedUpgradePlanId}
                            onChange={(e) =>
                              handleSelectPlanInUpgradeTab(e.target.value as PaidPlanId)
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-amber-500/50 text-white text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-400"
                          >
                            <option value="personal-pro">
                              Personal Pro Plan — PKR 50,000 / year (Extra seat: PKR 25,000)
                            </option>
                            <option value="ngo-plan">
                              NGO Plan (Organizations for the Blind) — PKR 100,000 / year (Extra seat: PKR 50,000)
                            </option>
                            <option value="commercial-market">
                              Commercial Market Plan — PKR 150,000 / year (Extra seat: PKR 75,000)
                            </option>
                            <option value="pay-as-you-go">
                              Book Conversion (Pay-As-You-Go — Word Rs. 10, BRF/DBT Rs. 20/page)
                            </option>
                            <option value="international-quote">
                              International Customer — Request Custom Quote via WhatsApp
                            </option>
                            <option
                              value="trial-1-day"
                              disabled={Boolean(activeUser.oneDayTrialClaimed)}
                            >
                              {activeUser.oneDayTrialClaimed
                                ? 'Complimentary 1-Day Full Pro Trial (Already Used — One-Time Offer)'
                                : 'Complimentary 1-Day Full Pro Trial — Auto-Activates for 24 Hours (One-Time)'}
                            </option>
                          </select>
                        </div>

                        {(selectedUpgradePlanId === 'personal-pro' ||
                          selectedUpgradePlanId === 'ngo-plan' ||
                          selectedUpgradePlanId === 'commercial-market') && (
                          <div>
                            <label
                              htmlFor="pro-upgrade-seats"
                              className="block text-xs font-bold text-slate-300 mb-1"
                            >
                              Total Seats (50% Off Extra)
                            </label>
                            <input
                              id="pro-upgrade-seats"
                              type="number"
                              min={1}
                              max={200}
                              value={requestedUpgradeSeats}
                              onChange={(e) =>
                                setRequestedUpgradeSeats(Math.max(1, Number(e.target.value) || 1))
                              }
                              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm font-mono tabular-nums focus:outline-none focus:border-amber-400"
                            />
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="pro-upgrade-account-type"
                            className="block text-xs font-bold text-slate-300 mb-1"
                          >
                            License Category
                          </label>
                          <select
                            id="pro-upgrade-account-type"
                            value={proUpgradeAccountType}
                            onChange={(e) => setProUpgradeAccountType(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                          >
                            {ACCOUNT_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="pro-upgrade-org"
                            className="block text-xs font-bold text-slate-300 mb-1"
                          >
                            Organization / School / Braille Press (Optional)
                          </label>
                          <input
                            id="pro-upgrade-org"
                            type="text"
                            value={proUpgradeOrgName}
                            onChange={(e) => setProUpgradeOrgName(e.target.value)}
                            placeholder="School, NGO, University, Braille Press..."
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="pro-upgrade-message"
                            className="block text-xs font-bold text-slate-300 mb-1"
                          >
                            Note for Shahid Sohail Zafar
                          </label>
                          <input
                            id="pro-upgrade-message"
                            type="text"
                            value={proUpgradeMessage}
                            onChange={(e) => setProUpgradeMessage(e.target.value)}
                            placeholder="Share book pages, seat needs, renewal, or country for international quote..."
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="text-xs text-slate-400 tabular-nums">
                          {selectedUpgradePlanId === 'personal-pro' ||
                          selectedUpgradePlanId === 'ngo-plan' ||
                          selectedUpgradePlanId === 'commercial-market' ? (
                            (() => {
                              const calc = calculateAnnualPlanPricing(
                                selectedUpgradePlanId,
                                requestedUpgradeSeats
                              );
                              return (
                                <span>
                                  Estimated Year 1:{' '}
                                  <strong className="text-white">
                                    {formatPkr(calc.firstYearTotalPkr)}
                                  </strong>{' '}
                                  · Renewal (50% off):{' '}
                                  <strong className="text-emerald-300">
                                    {formatPkr(calc.renewalTotalPkr)}/yr
                                  </strong>
                                </span>
                              );
                            })()
                          ) : (
                            <span>
                              Selected: <strong className="text-white">{getPlanDisplayLabelById(selectedUpgradePlanId)}</strong>
                            </span>
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="py-2.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>
                            {submitting
                              ? selectedUpgradePlanId === 'trial-1-day'
                                ? 'Activating 1-Day Trial...'
                                : 'Sending Request...'
                              : selectedUpgradePlanId === 'trial-1-day'
                              ? activeUser.oneDayTrialClaimed
                                ? '1-Day Trial Already Used'
                                : 'Activate Free 1-Day Pro Trial Now'
                              : activeUser.proUpgradeStatus === 'pending' || Boolean(activeUser.proUpgradeRequestedAt)
                              ? 'Update Plan / Pro Request'
                              : 'Submit Plan Request to Shahid'}
                          </span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          ) : welcomeView === 'downloads' ? (
            /* ===================================================================== */
            /* VIEW B1: LOGGED-OUT FULL DOWNLOADS PAGE (Live Build Date & Time)      */
            /* ===================================================================== */
            <div className="space-y-6">
              <NativeDownloadsPanel
                isOnline={isOnline}
                showBackButton
                backLabel="Back to Welcome & Sign In"
                onBack={() => setWelcomeView('welcome')}
                onOpenUserGuide={onOpenUserGuide}
              />
            </div>
          ) : (
            /* ===================================================================== */
            /* VIEW B2: LOGGED-OUT WELCOME SCREEN (Unified with sbraille.github.io)  */
            /* ===================================================================== */
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (7 cols): Unified Hero, Proof Strip & Edition Overview */}
              <div className="lg:col-span-7">
                <section
                  aria-label="About SBraille Version 1.0"
                  className="p-5 sm:p-7 rounded-2xl bg-slate-950 border border-slate-800 space-y-6"
                >
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-amber-300 font-bold">Version 1.0</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span>Screen-Reader First</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span>Made by Shahid Sohail Zafar</span>
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-[1.12] font-display">
                      Every Dot. Every Device. Everywhere.
                    </h2>
                    <p
                      id="sbraille-welcome-modal-desc"
                      className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl"
                    >
                      SBraille is an accessible Braille transcriber, tactile graphics converter, and hardware publishing suite built for totally blind and low-vision readers, transcribers, teachers, and Braille presses — working across Windows, Android, Linux, macOS, and refreshable Braille displays.
                    </p>
                  </div>

                  {/* Unified Hero CTA Row (mirrors sbraille.github.io) */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleOpenDownloadsSection}
                        className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition cursor-pointer"
                      >
                        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Download Installers</span>
                      </button>
                      {onOpenUserGuide && (
                        <button
                          type="button"
                          onClick={() => onOpenUserGuide('introduction')}
                          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 min-h-[44px] transition cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                          <span>User Guide</span>
                        </button>
                      )}
                      <a
                        href={SBRAILLE_WEBSITE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-2 text-xs sm:text-sm font-bold text-sky-300 hover:text-sky-200 underline inline-flex items-center gap-1 min-h-[44px]"
                      >
                        <span>Visit sbraille.github.io</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </div>

                    <p className="text-xs text-slate-400 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                      <span>
                        Latest installer build:{' '}
                        <strong className="text-slate-200 font-semibold">
                          {releaseInfo.builtAtDisplayPkt}
                        </strong>{' '}
                        ({releaseInfo.tag})
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={handleOpenDownloadsSection}
                        className="text-amber-300 hover:text-amber-200 font-semibold underline cursor-pointer"
                      >
                        View all downloads
                      </button>
                    </p>
                  </div>

                  {/* Unified 4-Item Tabular Proof Strip (mirrors sbraille.github.io) */}
                  <div
                    aria-label="SBraille coverage summary"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xl sm:text-2xl font-extrabold text-amber-300 font-display tabular-nums leading-tight">
                        372
                      </div>
                      <div className="text-xs text-slate-300 leading-snug">
                        Braille tables · 331 languages
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xl sm:text-2xl font-extrabold text-emerald-300 font-display tabular-nums leading-tight">
                        260
                      </div>
                      <div className="text-xs text-slate-300 leading-snug">
                        Embossers · 33 brands
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xl sm:text-2xl font-extrabold text-sky-300 font-display tabular-nums leading-tight">
                        73
                      </div>
                      <div className="text-xs text-slate-300 leading-snug">
                        Braille displays · 19 brands
                      </div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xl sm:text-2xl font-extrabold text-white font-display tabular-nums leading-tight">
                        24h Check
                      </div>
                      <div className="text-xs text-slate-300 leading-snug">
                        Daily Pro check · auto sign-in
                      </div>
                    </div>
                  </div>

                  {/* Side-by-Side Edition Comparison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="p-4 rounded-xl bg-slate-900/70 border border-emerald-500/40 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                          Personal Edition
                        </span>
                        <span className="text-xs font-bold text-emerald-200 tabular-nums">
                          Free Forever
                        </span>
                      </div>
                      <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed">
                        <li>
                          • <strong className="text-white">Unlimited pages</strong> whenever you type manually using 6-Key Perkins entry
                        </li>
                        <li>
                          • <strong className="text-white">Any 1 page of your choice</strong> at a time for imported files (unlimited daily use)
                        </li>
                        <li>
                          • <strong className="text-white">All display views included</strong> (up to 32 Braille cells, Page View, 6-Dot, ASCII &amp; Print)
                        </li>
                        <li>
                          • <strong className="text-white">Clean embossing &amp; saving</strong> with zero forced footer lines
                        </li>
                      </ul>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/70 border border-amber-500/40 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                          Full Pro &amp; Institutional
                        </span>
                        <span className="text-xs font-bold text-amber-200">
                          1-Day Free Trial
                        </span>
                      </div>
                      <ul className="text-xs text-slate-300 space-y-1.5 leading-relaxed">
                        <li>
                          • <strong className="text-white">Unlimited multi-page books</strong> exported &amp; embossed together in one go
                        </li>
                        <li>
                          • <strong className="text-white">Custom Braille Table Editor</strong> to customize or add dot rules for any language
                        </li>
                        <li>
                          • <strong className="text-white">Sighted Proofreading PDFs</strong>, PEF XML press files &amp; up to 80 display cells
                        </li>
                        <li>
                          • Verifies license online once every 24 hours (no grace period)
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Quick Tours, Chapters & Direct Support Strip */}
                  <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      {onStartGuidedTour && (
                        <>
                          <button
                            type="button"
                            onClick={() => onStartGuidedTour('ur')}
                            className="text-amber-300 hover:text-amber-200 font-bold underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Film className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>5-Min Tour (UR)</span>
                          </button>
                          <span className="text-slate-700" aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onStartGuidedTour('en')}
                            className="text-sky-300 hover:text-sky-200 font-bold underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Film className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>5-Min Tour (EN)</span>
                          </button>
                        </>
                      )}
                      {onOpenUserGuide && (
                        <>
                          <span className="text-slate-700" aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onOpenUserGuide('urdu-pakistan')}
                            className="text-slate-200 hover:text-amber-200 font-semibold underline cursor-pointer"
                          >
                            Urdu Grade-2
                          </button>
                        </>
                      )}
                      {onOpenBusinessVideo && (
                        <>
                          <span className="text-slate-700" aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onOpenBusinessVideo('en')}
                            className="text-slate-200 hover:text-sky-200 font-semibold underline cursor-pointer"
                          >
                            Pro Showcase
                          </button>
                        </>
                      )}
                    </div>

                    <a
                      href={buildWhatsappChatUrl(
                        'Assalam-o-Alaikum Shahid Sohail Zafar! I am on the SBraille v1.0 Welcome Screen and would like to ask about a Personal Account or 1-Day Pro Trial.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-300 hover:text-emerald-200 font-bold inline-flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>WhatsApp ({SHAHID_WHATSAPP_DISPLAY})</span>
                    </a>
                  </div>
                </section>
              </div>

              {/* Right Column (5 cols): Clean Sign-In & Personal Account Registration Card */}
              <div className="lg:col-span-5">
                <div className="p-5 sm:p-6 rounded-2xl bg-slate-950 border border-slate-800 shadow-xl space-y-5">
                  {/* Mode Switcher Tabs */}
                  <div
                    className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800"
                    role="tablist"
                    aria-label="Account Authentication Tabs"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authTab === 'login'}
                      onClick={() => {
                        setAuthTab('login');
                        setErrorMsg('');
                        setStatusMessage('');
                      }}
                      className={`py-2.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        authTab === 'login'
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Sign In</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authTab === 'signup' || authTab === 'confirm-email'}
                      onClick={() => {
                        setAuthTab('signup');
                        setErrorMsg('');
                        setStatusMessage('');
                      }}
                      className={`py-2.5 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        authTab === 'signup' || authTab === 'confirm-email'
                          ? 'bg-emerald-500 text-slate-950 shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Create Free Account</span>
                    </button>
                  </div>

                  {/* TAB 1: SIGN IN WITH USERNAME & PASSWORD + AUTO SIGN-IN NEXT TIME */}
                  {authTab === 'login' && (
                    <form onSubmit={handleUsernamePasswordLogin} className="space-y-4">
                      <div>
                        <h3 className="text-base font-extrabold text-white">
                          Sign in to your SBraille account
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Enter your username or verified email address and password to open your Braille transcriber.
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="sbraille-login-identifier"
                          className="block text-xs font-bold text-slate-200 mb-1.5"
                        >
                          Username or E-Mail <span className="text-rose-400">*</span>
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            ref={loginInputRef}
                            id="sbraille-login-identifier"
                            type="text"
                            required
                            autoComplete="username"
                            value={loginIdentifier}
                            onChange={(e) => setLoginIdentifier(e.target.value)}
                            placeholder="e.g. your_username or email@example.com"
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor="sbraille-login-password"
                            className="block text-xs font-bold text-slate-200"
                          >
                            Password <span className="text-rose-400">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setForgotIdentifier(loginIdentifier.trim());
                              setForgotStep('request');
                              setForgotResetCode('');
                              setForgotNewPassword('');
                              setForgotConfirmPassword('');
                              setErrorMsg('');
                              setStatusMessage('');
                              setAuthTab('forgot-password');
                              if (!challengeToken) void loadMathChallenge(false);
                            }}
                            className="text-xs font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative flex items-center">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="sbraille-login-password"
                            type={showLoginPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="Enter your password..."
                            className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((v) => !v)}
                            aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 p-1 text-slate-400 hover:text-white"
                          >
                            {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Sign in automatically next time you open SBraille */}
                      <label
                        htmlFor="sbraille-auto-signin-checkbox"
                        className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-900/90 border border-slate-800 cursor-pointer select-none"
                      >
                        <input
                          id="sbraille-auto-signin-checkbox"
                          type="checkbox"
                          checked={autoSignInNextTime}
                          onChange={(e) => handleToggleAutoSignInPreference(e.target.checked)}
                          className="mt-0.5 w-4 h-4 rounded accent-amber-400 cursor-pointer"
                        />
                        <span className="text-xs text-slate-200 leading-snug">
                          <strong className="text-white block">
                            Sign in automatically next time you open SBraille
                          </strong>
                          <span className="text-slate-400 text-[11px]">
                            Skips this welcome screen on future launches and opens straight into your Braille workspace.
                          </span>
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
                      >
                        <ShieldCheck className="w-5 h-5" />
                        <span>{submitting ? 'Signing In...' : 'Sign In to SBraille Transcriber'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <span>New to SBraille?</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('signup');
                            setErrorMsg('');
                            setStatusMessage('');
                          }}
                          className="text-emerald-300 hover:text-emerald-200 font-bold underline cursor-pointer"
                        >
                          Create a free lifetime Personal Account →
                        </button>
                      </div>
                    </form>
                  )}

                  {/* TAB 2: COMPLETE GENERAL-STYLE SIGN UP FORM */}
                  {authTab === 'signup' && (
                    <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
                      <div>
                        <h3 className="text-base font-extrabold text-white">
                          Create your free Personal SBraille Account
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Confirm your email after applying to activate your lifetime Personal Edition and launch the Startup Setup Wizard.
                        </p>
                      </div>

                      {/* Row 1: Full Name & Username + Availability Checker */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="signup-fullname"
                            className="block text-xs font-bold text-slate-200 mb-1"
                          >
                            Full Name <span className="text-rose-400">*</span>
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              ref={signupNameRef}
                              id="signup-fullname"
                              type="text"
                              required
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Your full name"
                              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="signup-username"
                            className="block text-xs font-bold text-slate-200 mb-1"
                          >
                            Username <span className="text-rose-400">*</span>
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              id="signup-username"
                              type="text"
                              required
                              value={username}
                              onChange={(e) => {
                                const cleaned = e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, '');
                                setUsername(cleaned);
                                setUsernameCheckStatus((prev) => ({ ...prev, checked: false }));
                              }}
                              onBlur={() => {
                                if (username.trim().length >= 3 && !usernameCheckStatus.checked) {
                                  void handleCheckUsername(username);
                                }
                              }}
                              placeholder="e.g. ali_braille"
                              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-emerald-400"
                            />
                            <button
                              type="button"
                              onClick={() => void handleCheckUsername(username)}
                              disabled={usernameCheckStatus.checking}
                              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-[11px] flex items-center gap-1 shrink-0 transition cursor-pointer"
                              title="Check if this username is available"
                            >
                              <Search className="w-3.5 h-3.5" />
                              <span>{usernameCheckStatus.checking ? '...' : 'Check'}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Username Check Result & Clickable Suggestions */}
                      {usernameCheckStatus.checked && (
                        <div
                          className={`p-2.5 rounded-xl border text-xs ${
                            usernameCheckStatus.available
                              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                              : 'bg-amber-950/60 border-amber-500/50 text-amber-200'
                          }`}
                        >
                          <div className="font-bold flex items-center gap-1.5">
                            {usernameCheckStatus.available ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                            )}
                            <span>{usernameCheckStatus.message}</span>
                          </div>
                          {usernameCheckStatus.suggestions.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] text-slate-300">Available options:</span>
                              {usernameCheckStatus.suggestions.map((sug) => (
                                <button
                                  key={sug}
                                  type="button"
                                  onClick={() => {
                                    setUsername(sug);
                                    void handleCheckUsername(sug);
                                  }}
                                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-emerald-900 border border-slate-700 text-emerald-300 font-mono text-[11px] font-bold"
                                >
                                  @{sug}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Row 2: E-Mail & WhatsApp Number */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="signup-email"
                            className="block text-xs font-bold text-slate-200 mb-1"
                          >
                            E-Mail Address <span className="text-rose-400">*</span>
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="signup-email"
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@example.com"
                              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="signup-whatsapp"
                            className="block text-xs font-bold text-slate-200 mb-1"
                          >
                            WhatsApp Number <span className="text-rose-400">*</span>
                          </label>
                          <div className="flex gap-1.5">
                            <select
                              aria-label="Country Calling Code"
                              value={countryCode}
                              onChange={(e) => setCountryCode(e.target.value)}
                              className="w-28 px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-[11px] font-semibold focus:outline-none focus:border-emerald-400"
                            >
                              {COUNTRY_CODES.map((c) => (
                                <option key={c.code} value={c.code}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                            <div className="relative flex-1 min-w-0">
                              <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="signup-whatsapp"
                                type="tel"
                                required
                                value={whatsappNumber}
                                onChange={(e) => setWhatsappNumber(e.target.value)}
                                placeholder="3001234567"
                                className="w-full pl-8 pr-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Row 3: Password & Retype Password */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="signup-password"
                            className="block text-xs font-bold text-slate-200 mb-1"
                          >
                            Password (Min 6 chars) <span className="text-rose-400">*</span>
                          </label>
                          <div className="relative flex items-center">
                            <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="signup-password"
                              type={showSignupPassword ? 'text' : 'password'}
                              required
                              autoComplete="new-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Create password..."
                              className="w-full pl-8 pr-9 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                            />
                            <button
                              type="button"
                              onClick={() => setShowSignupPassword((v) => !v)}
                              aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-2.5 text-slate-400 hover:text-white"
                            >
                              {showSignupPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="signup-confirm-password"
                            className="block text-xs font-bold text-slate-200 mb-1"
                          >
                            Retype Password <span className="text-rose-400">*</span>
                          </label>
                          <div className="relative flex items-center">
                            <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="signup-confirm-password"
                              type={showSignupPassword ? 'text' : 'password'}
                              required
                              autoComplete="new-password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="Retype password..."
                              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Row 4: Account Role, Organization & City/Country */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label
                            htmlFor="signup-account-type"
                            className="block text-[11px] font-bold text-slate-300 mb-1"
                          >
                            Account Role
                          </label>
                          <select
                            id="signup-account-type"
                            value={accountType}
                            onChange={(e) => setAccountType(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                          >
                            {ACCOUNT_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="signup-organization"
                            className="block text-[11px] font-bold text-slate-300 mb-1"
                          >
                            Organization / School
                          </label>
                          <div className="relative">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="signup-organization"
                              type="text"
                              value={organizationName}
                              onChange={(e) => setOrganizationName(e.target.value)}
                              placeholder="Optional"
                              className="w-full pl-8 pr-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="signup-city-country"
                            className="block text-[11px] font-bold text-slate-300 mb-1"
                          >
                            City &amp; Country
                          </label>
                          <div className="relative">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="signup-city-country"
                              type="text"
                              value={cityCountry}
                              onChange={(e) => setCityCountry(e.target.value)}
                              placeholder="e.g. Lahore, PK"
                              className="w-full pl-8 pr-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Row 5: Message for Shahid */}
                      <div>
                        <label
                          htmlFor="signup-message-shahid"
                          className="block text-xs font-bold text-slate-200 mb-1"
                        >
                          Message for Shahid (Optional note or Braille requirements)
                        </label>
                        <textarea
                          id="signup-message-shahid"
                          rows={2}
                          value={messageForShahid}
                          onChange={(e) => setMessageForShahid(e.target.value)}
                          placeholder="Share a quick greeting or tell Shahid how you plan to use SBraille..."
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      {/* Row 6: Mathematical Challenge Captcha */}
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <Calculator className="w-4 h-4 text-amber-400 shrink-0" />
                            <div>
                              <label
                                htmlFor="signup-math-captcha"
                                className="block text-xs font-extrabold text-amber-300"
                                aria-live="polite"
                              >
                                Security Check: {loadingChallenge ? 'Loading new question...' : challengeQuestion}
                              </label>
                              <span className="text-[11px] text-slate-400">
                                Valid for 60 minutes — refreshes automatically if needed
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              id="signup-math-captcha"
                              type="text"
                              inputMode="numeric"
                              required
                              disabled={loadingChallenge || !challengeToken}
                              value={challengeAnswer}
                              onChange={(e) => setChallengeAnswer(e.target.value)}
                              placeholder="Answer"
                              className="w-20 px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-400/60 text-white font-mono font-extrabold text-sm text-center focus:outline-none focus:border-amber-300 disabled:opacity-50"
                            />
                            <button
                              type="button"
                              onClick={() => void loadMathChallenge(true)}
                              disabled={loadingChallenge}
                              aria-label="Get a new math question"
                              title="New math question"
                              className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className={`w-4 h-4 ${loadingChallenge ? 'animate-spin' : ''}`} />
                            </button>
                          </div>
                        </div>
                        {challengeLoadError && (
                          <p role="alert" className="text-[11px] text-rose-300 font-semibold">
                            {challengeLoadError}
                          </p>
                        )}
                      </div>

                      {/* Sign in automatically next time checkbox on Sign-Up too */}
                      <label
                        htmlFor="sbraille-signup-auto-signin"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 cursor-pointer select-none"
                      >
                        <input
                          id="sbraille-signup-auto-signin"
                          type="checkbox"
                          checked={autoSignInNextTime}
                          onChange={(e) => handleToggleAutoSignInPreference(e.target.checked)}
                          className="w-4 h-4 rounded accent-emerald-400 cursor-pointer"
                        />
                        <span className="text-xs text-slate-200 font-semibold">
                          Sign in automatically next time you open SBraille
                        </span>
                      </label>

                      {/* Apply / Sign Up Submit Button */}
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
                      >
                        <UserCheck className="w-5 h-5" />
                        <span>
                          {submitting
                            ? 'Creating Account & Sending Code...'
                            : 'Apply & Confirm Email for Free Account'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  )}

                  {/* TAB 3: EMAIL CONFIRMATION STEP TO ACTIVATE PERSONAL ACCOUNT */}
                  {authTab === 'confirm-email' && (
                    <form onSubmit={handleConfirmEmailSubmit} className="space-y-4">
                      <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 space-y-2">
                        <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                          <Mail className="w-4 h-4" />
                          <span>Final Step: Confirm Your E-Mail</span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          We sent a 6-digit confirmation code to{' '}
                          <strong className="text-white">{pendingConfirmEmailOrUsername}</strong>
                          {pendingConfirmFullName ? ` (${pendingConfirmFullName})` : ''}. Enter it below to activate your free lifetime Personal Account and open the Startup Setup Wizard.
                        </p>
                        {verificationCodePreview && (
                          <div className="p-2.5 rounded-lg bg-slate-900 border border-amber-400/60 text-xs text-amber-200 flex items-center justify-between gap-2">
                            <span>
                              Instant Code:{' '}
                              <strong className="font-mono text-base text-white">{verificationCodePreview}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => setVerificationCodeInput(verificationCodePreview)}
                              className="px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-extrabold text-[11px]"
                            >
                              Auto-Fill
                            </button>
                          </div>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="confirm-email-code-input"
                          className="block text-xs font-bold text-slate-200 mb-1.5"
                        >
                          6-Digit Confirmation Code <span className="text-rose-400">*</span>
                        </label>
                        <input
                          ref={confirmCodeRef}
                          id="confirm-email-code-input"
                          type="text"
                          inputMode="numeric"
                          required
                          value={verificationCodeInput}
                          onChange={(e) =>
                            setVerificationCodeInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                          }
                          placeholder="000000"
                          className="w-full px-4 py-3 rounded-xl bg-slate-900 border-2 border-emerald-500/60 text-white font-mono font-extrabold text-lg tracking-widest text-center focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex-1 py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          <span>{submitting ? 'Activating...' : 'Confirm & Launch Setup Wizard'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleResendConfirmationCode()}
                          disabled={submitting}
                          className="py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs transition cursor-pointer"
                        >
                          Resend Code
                        </button>
                      </div>
                    </form>
                  )}

                  {/* TAB 4: FORGOT PASSWORD / RESET PASSWORD FLOW */}
                  {authTab === 'forgot-password' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-extrabold text-white">
                          {forgotStep === 'request' ? 'Reset your password' : 'Enter reset code & new password'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('login');
                            setForgotStep('request');
                            setErrorMsg('');
                            setStatusMessage('');
                          }}
                          className="text-xs font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                        >
                          ← Back to Sign In
                        </button>
                      </div>

                      {forgotStep === 'request' ? (
                        <form onSubmit={handleForgotPasswordRequest} className="space-y-3.5">
                          <p className="text-xs text-slate-300 leading-relaxed">
                            Enter your registered username or email address. We will send a 6-digit password reset code to your email (valid for 20 minutes).
                          </p>

                          <div>
                            <label
                              htmlFor="forgot-identifier-input"
                              className="block text-xs font-bold text-slate-200 mb-1.5"
                            >
                              Username or E-Mail <span className="text-rose-400">*</span>
                            </label>
                            <div className="relative">
                              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                ref={forgotIdentifierRef}
                                id="forgot-identifier-input"
                                type="text"
                                required
                                autoComplete="username"
                                value={forgotIdentifier}
                                onChange={(e) => setForgotIdentifier(e.target.value)}
                                placeholder="e.g. your_username or email@example.com"
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
                              />
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <Calculator className="w-4 h-4 text-amber-400 shrink-0" />
                                <label
                                  htmlFor="forgot-math-captcha"
                                  className="block text-xs font-extrabold text-amber-300"
                                  aria-live="polite"
                                >
                                  Security Check: {loadingChallenge ? 'Loading new question...' : challengeQuestion}
                                </label>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  id="forgot-math-captcha"
                                  type="text"
                                  inputMode="numeric"
                                  required
                                  disabled={loadingChallenge || !challengeToken}
                                  value={challengeAnswer}
                                  onChange={(e) => setChallengeAnswer(e.target.value)}
                                  placeholder="Answer"
                                  className="w-20 px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-400/60 text-white font-mono font-extrabold text-sm text-center focus:outline-none focus:border-amber-300 disabled:opacity-50"
                                />
                                <button
                                  type="button"
                                  onClick={() => void loadMathChallenge(true)}
                                  disabled={loadingChallenge}
                                  aria-label="Get a new math question"
                                  title="New math question"
                                  className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer disabled:opacity-50"
                                >
                                  <RefreshCw className={`w-4 h-4 ${loadingChallenge ? 'animate-spin' : ''}`} />
                                </button>
                              </div>
                            </div>
                            {challengeLoadError && (
                              <p role="alert" className="text-[11px] text-rose-300 font-semibold">
                                {challengeLoadError}
                              </p>
                            )}
                          </div>

                          <button
                            type="submit"
                            disabled={submitting || !challengeToken}
                            className="w-full py-3.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
                          >
                            <Mail className="w-4 h-4" />
                            <span>{submitting ? 'Sending Reset Code...' : 'Send 6-Digit Reset Code'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setForgotStep('reset');
                              setErrorMsg('');
                            }}
                            className="w-full text-center text-xs text-slate-300 hover:text-white underline cursor-pointer"
                          >
                            Already have a 6-digit reset code? Enter it now
                          </button>
                        </form>
                      ) : (
                        <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5">
                          <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-100 leading-relaxed">
                            Check your email (including Spam/Junk) for the 6-digit code sent for{' '}
                            <strong className="text-white">{forgotIdentifier}</strong>.
                            {!forgotEmailDelivered && (
                              <span className="block mt-1 text-rose-200 font-semibold">
                                Automated email delivery may be unavailable right now. If you do not receive a code, contact Shahid on WhatsApp ({SHAHID_WHATSAPP_DISPLAY}).
                              </span>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="forgot-reset-code-input"
                              className="block text-xs font-bold text-slate-200 mb-1"
                            >
                              6-Digit Reset Code <span className="text-rose-400">*</span>
                            </label>
                            <input
                              ref={forgotCodeRef}
                              id="forgot-reset-code-input"
                              type="text"
                              inputMode="numeric"
                              required
                              value={forgotResetCode}
                              onChange={(e) =>
                                setForgotResetCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                              }
                              placeholder="000000"
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border-2 border-amber-400/60 text-white font-mono font-extrabold text-lg tracking-widest text-center focus:outline-none focus:border-amber-300"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="forgot-new-password-input"
                              className="block text-xs font-bold text-slate-200 mb-1"
                            >
                              New Password (min 6 characters) <span className="text-rose-400">*</span>
                            </label>
                            <div className="relative flex items-center">
                              <input
                                id="forgot-new-password-input"
                                type={showForgotPassword ? 'text' : 'password'}
                                required
                                autoComplete="new-password"
                                minLength={6}
                                value={forgotNewPassword}
                                onChange={(e) => setForgotNewPassword(e.target.value)}
                                placeholder="Enter new password..."
                                className="w-full px-3 pr-11 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
                              />
                              <button
                                type="button"
                                onClick={() => setShowForgotPassword((v) => !v)}
                                aria-label={showForgotPassword ? 'Hide new password' : 'Show new password'}
                                className="absolute right-3 p-1 text-slate-400 hover:text-white"
                              >
                                {showForgotPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="forgot-confirm-password-input"
                              className="block text-xs font-bold text-slate-200 mb-1"
                            >
                              Confirm New Password <span className="text-rose-400">*</span>
                            </label>
                            <input
                              id="forgot-confirm-password-input"
                              type={showForgotPassword ? 'text' : 'password'}
                              required
                              autoComplete="new-password"
                              minLength={6}
                              value={forgotConfirmPassword}
                              onChange={(e) => setForgotConfirmPassword(e.target.value)}
                              placeholder="Re-enter new password..."
                              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="submit"
                              disabled={submitting}
                              className="flex-1 py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{submitting ? 'Resetting...' : 'Reset Password'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setForgotStep('request');
                                setErrorMsg('');
                                if (!challengeToken) void loadMathChallenge(false);
                              }}
                              disabled={submitting}
                              className="py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                            >
                              Request New Code
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </div>
              </div>

              {/* Official Paid Pro Plans (Pakistan PKR), Pay-As-You-Go Book Conversion & International Quote */}
              <div id="welcome-plans-section">
                <PricingPlansShowcase
                  variant="welcome"
                  onStartFreeAccount={() => {
                    setAuthTab('signup');
                    setErrorMsg('');
                    setStatusMessage('');
                    setTimeout(() => signupNameRef.current?.focus(), 80);
                  }}
                />
              </div>
            </div>
          )}

          <footer
            role="contentinfo"
            aria-label="SBraille Footer"
            className="pt-5 mt-4 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <FooterCopyrightUpdates align="left" />
            <nav
              aria-label="Footer links"
              className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-300"
            >
              <a
                href={SBRAILLE_WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-amber-300 underline"
              >
                sbraille.github.io
              </a>
              <button
                type="button"
                onClick={handleOpenDownloadsSection}
                className="hover:text-amber-300 underline cursor-pointer"
              >
                Downloads
              </button>
              <a
                href={SBRAILLE_DOWNLOADS_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-amber-300 underline"
              >
                GitHub Downloads
              </a>
              <a
                href={SBRAILLE_RELEASES_LATEST_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-amber-300 underline"
              >
                Releases
              </a>
              {onOpenUserGuide && (
                <button
                  type="button"
                  onClick={() => onOpenUserGuide('introduction')}
                  className="hover:text-amber-300 underline cursor-pointer"
                >
                  User Guide
                </button>
              )}
            </nav>
          </footer>
        </div>
      </div>
    </div>
  );
};
