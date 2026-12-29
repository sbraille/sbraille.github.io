import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { forceBrowserFileDownload } from '../utils/sbrailleLibraryStore';
import {
  DEFAULT_ADMIN_SYSTEM_CONFIG,
  DEFAULT_ADMIN_EMAIL_SETTINGS,
  DEFAULT_USER_PROFILE_TEMPLATES,
  formatDurationSecondsHuman,
  type AdminSystemConfig,
  type AdminEmailSettings,
  type AdminAuditEntry,
  type AdminTelemetrySummary,
  type InstitutionalLicensePlan,
  type RegisteredSBrailleUser,
  type RetainedUserFile24h,
  type AdminEmailAlertRecord,
  type UserProfilePresetId,
  type AccessDurationUnit,
  type UserFeaturePermissions,
  type UserUsageLimits,
} from '../types/adminConfig';
import { getAllAvailableTables } from '../utils/liblouisTables';
import { EMBOSSER_CATALOG } from '../utils/embosserEngine';
import { parseUserDotsInputToAscii, upsertRuleForTable } from '../utils/customTablesStore';
import { asciiToUnicode } from '../utils/brailleCore';
import { formatPakistanStandardTime } from '../hooks/usePWAInstall';
import { FooterCopyrightUpdates } from './AppFooter';
import { screenReader } from '../utils/screenReaderAssistant';
import { BRAILLE_DISPLAY_CATALOG } from '../utils/brailleDisplayCatalog';
import { onAuthStateChanged, type User as FirebaseAuthUser } from 'firebase/auth';
import {
  auth,
  friendlyFirebaseAuthError,
  signInWithEmailPassword,
  signInWithGoogleForCloudSync,
} from '../firebase';
import {
  batchImportEmailsToCloudDirectory,
  deleteAdminUserFromCloudDirectory,
  fetchAllCloudUsersForAdmin,
  isVerifiedAdminFirebaseUser,
  mergeUsersWithCloudDirectory,
  saveAdminUserToCloudDirectory,
} from '../utils/userDirectorySync';
import {
  ALL_OFFICIAL_LICENSE_PLANS,
  ANNUAL_PRO_PLANS,
  PAY_AS_YOU_GO_RATES,
  buildShareablePricingSummaryText,
  calculateAnnualPlanPricing,
  formatPkr,
} from '../data/pricingPlans';

export type AdminSectionId =
  | 'overview'
  | 'users'
  | 'files24h'
  | 'profiles'
  | 'release'
  | 'broadcast'
  | 'braille'
  | 'hardware'
  | 'security';

interface AdminPortalWindowProps {
  onExitToPublicApp: () => void;
  onPublicConfigUpdated?: (config: Partial<AdminSystemConfig>) => void;
}

const ADMIN_SECTIONS: Array<{
  id: AdminSectionId;
  headingId: string;
  number: number;
  label: string;
  shortcut: string;
}> = [
  {
    id: 'overview',
    headingId: 'admin-sec-1-overview',
    number: 1,
    label: 'System Overview & PKT Status',
    shortcut: 'Alt+1',
  },
  {
    id: 'users',
    headingId: 'admin-sec-2-users',
    number: 2,
    label: 'Users List, Permissions, Duration & Device/IP',
    shortcut: 'Alt+2',
  },
  {
    id: 'files24h',
    headingId: 'admin-sec-3-files24h',
    number: 3,
    label: 'User Files (Last 24 Hours) — Inspect & Retrieve',
    shortcut: 'Alt+3',
  },
  {
    id: 'profiles',
    headingId: 'admin-sec-4-profiles',
    number: 4,
    label: 'Pre-Defined User Profiles & Email Alerts (rjssz@live.com)',
    shortcut: 'Alt+4',
  },
  {
    id: 'release',
    headingId: 'admin-sec-5-release',
    number: 5,
    label: 'Publish Offline Update Release (PKT)',
    shortcut: 'Alt+5',
  },
  {
    id: 'braille',
    headingId: 'admin-sec-6-braille',
    number: 6,
    label: 'Braille Tables, Global Contractions & Embosser Defaults',
    shortcut: 'Alt+6',
  },
  {
    id: 'security',
    headingId: 'admin-sec-7-security',
    number: 7,
    label: 'Broadcast Banner, Admin Password & PKT Audit Log',
    shortcut: 'Alt+7',
  },
];

export const AdminPortalWindow: React.FC<AdminPortalWindowProps> = ({
  onExitToPublicApp,
  onPublicConfigUpdated,
}) => {
  // Session token held strictly in React memory
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string>('');
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(null);

  // Auth status from server
  const [authStatusLoading, setAuthStatusLoading] = useState<boolean>(true);
  const [needsFirstRunClaim, setNeedsFirstRunClaim] = useState<boolean>(false);

  // Login / Claim form states (strictly blank by default — never pre-filled)
  const [usernameInput, setUsernameInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');

  // Unified Dashboard state
  const [config, setConfig] = useState<AdminSystemConfig>(DEFAULT_ADMIN_SYSTEM_CONFIG);
  const [telemetry, setTelemetry] = useState<AdminTelemetrySummary | null>(null);
  const [auditLog, setAuditLog] = useState<AdminAuditEntry[]>([]);
  const [usersList, setUsersList] = useState<RegisteredSBrailleUser[]>([]);
  const [files24hList, setFiles24hList] = useState<RetainedUserFile24h[]>([]);
  const [emailAlertsList, setEmailAlertsList] = useState<AdminEmailAlertRecord[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState<boolean>(false);
  const [savingConfig, setSavingConfig] = useState<boolean>(false);
  const [liveStatusMessage, setLiveStatusMessage] = useState<string>('');
  const [liveAlertMessage, setLiveAlertMessage] = useState<string>('');

  // User search & Unified Single Complete Account / Upgrade / Organization License Form state
  const [userSearchQuery, setUserSearchQuery] = useState<string>('');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [unifiedFullName, setUnifiedFullName] = useState<string>('');
  const [unifiedUsername, setUnifiedUsername] = useState<string>('');
  const [unifiedUsernameCheckMsg, setUnifiedUsernameCheckMsg] = useState<string>('');
  const [unifiedUsernameAvailable, setUnifiedUsernameAvailable] = useState<boolean | null>(null);
  const [unifiedPassword, setUnifiedPassword] = useState<string>('');
  const [unifiedConfirmPassword, setUnifiedConfirmPassword] = useState<string>('');
  const [showUnifiedPassword, setShowUnifiedPassword] = useState<boolean>(false);
  const [unifiedEmail, setUnifiedEmail] = useState<string>('');
  const [unifiedEmailVerified, setUnifiedEmailVerified] = useState<boolean>(true);
  const [unifiedCountryCode, setUnifiedCountryCode] = useState<string>('+92');
  const [unifiedWhatsapp, setUnifiedWhatsapp] = useState<string>('');
  const [unifiedAccountType, setUnifiedAccountType] = useState<string>('Individual / Personal');
  const [unifiedOrgName, setUnifiedOrgName] = useState<string>('');
  const [unifiedCityCountry, setUnifiedCityCountry] = useState<string>('');
  const [unifiedMessageForShahid, setUnifiedMessageForShahid] = useState<string>('');
  const [unifiedAdminNotes, setUnifiedAdminNotes] = useState<string>('');
  const [unifiedStatus, setUnifiedStatus] = useState<'active' | 'pending-approval' | 'banned' | 'expired'>('active');
  const [unifiedProfileId, setUnifiedProfileId] = useState<UserProfilePresetId>('full-access');
  const [unifiedProUpgradeStatus, setUnifiedProUpgradeStatus] = useState<'none' | 'pending' | 'approved'>('approved');
  const [unifiedDurationValue, setUnifiedDurationValue] = useState<number>(1);
  const [unifiedDurationUnit, setUnifiedDurationUnit] = useState<AccessDurationUnit>('years');
  const [unifiedAccessCode, setUnifiedAccessCode] = useState<string>('');
  const [unifiedIncludeOrgLicense, setUnifiedIncludeOrgLicense] = useState<boolean>(false);
  const [unifiedOrgPlan, setUnifiedOrgPlan] = useState<InstitutionalLicensePlan>('School / Institute');
  const [unifiedOrgMaxSeats, setUnifiedOrgMaxSeats] = useState<number>(25);
  const [unifiedOrgExpiresAt, setUnifiedOrgExpiresAt] = useState<string>('2028-12-31');
  const [unifiedFeatures, setUnifiedFeatures] = useState<UserFeaturePermissions>(
    DEFAULT_USER_PROFILE_TEMPLATES['full-access'].features
  );
  const [unifiedLimits, setUnifiedLimits] = useState<UserUsageLimits>(
    DEFAULT_USER_PROFILE_TEMPLATES['full-access'].limits
  );
  const [unifiedResetQuotas, setUnifiedResetQuotas] = useState<boolean>(false);
  const [savingUnifiedAccount, setSavingUnifiedAccount] = useState<boolean>(false);

  // Ban user controls
  const [banValue, setBanValue] = useState<number>(24);
  const [banUnit, setBanUnit] = useState<'hours' | 'days' | 'weeks' | 'months'>('hours');
  const [banReason, setBanReason] = useState<string>('Temporary administrative suspension');

  // 24-Hour File Inspector & Email Command Center state
  const [userFilterTab, setUserFilterTab] = useState<
    'all' | 'pending-pro' | 'pro-active' | 'personal' | 'suspended'
  >('all');

  // Permanent Firestore Cloud Directory & Bulk Import state
  const [cloudAdminUser, setCloudAdminUser] = useState<FirebaseAuthUser | null>(null);
  const [cloudAdminVerified, setCloudAdminVerified] = useState<boolean>(false);
  const [cloudSyncBusy, setCloudSyncBusy] = useState<boolean>(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<string>('');
  const [cloudCounts, setCloudCounts] = useState<{
    directory: number;
    grants: number;
    legacy: number;
  } | null>(null);
  const [cloudImportOpen, setCloudImportOpen] = useState<boolean>(false);
  const [cloudImportEmails, setCloudImportEmails] = useState<string>('');
  const [cloudImportProfile, setCloudImportProfile] = useState<UserProfilePresetId>('full-access');
  const [cloudImportDurationVal, setCloudImportDurationVal] = useState<number>(1);
  const [cloudImportDurationUnit, setCloudImportDurationUnit] = useState<AccessDurationUnit>('years');
  const [cloudImportNotes, setCloudImportNotes] = useState<string>('');
  const [cloudImporting, setCloudImporting] = useState<boolean>(false);
  const [cloudEmailOpen, setCloudEmailOpen] = useState<boolean>(false);
  const [cloudEmailInput, setCloudEmailInput] = useState<string>('akabbraillepress@gmail.com');
  const [cloudPasswordInput, setCloudPasswordInput] = useState<string>('');
  const [inspectedFile, setInspectedFile] = useState<RetainedUserFile24h | null>(null);
  const [previewEmailAlertId, setPreviewEmailAlertId] = useState<string | null>(null);
  const [togglingSubscription, setTogglingSubscription] = useState<boolean>(false);
  const [savingEmailSettings, setSavingEmailSettings] = useState<boolean>(false);
  const [showSmtpPassword, setShowSmtpPassword] = useState<boolean>(false);
  const [smtpVerifyFeedback, setSmtpVerifyFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [sendingTestEmail, setSendingTestEmail] = useState<boolean>(false);
  const [retryingEmailId, setRetryingEmailId] = useState<string | null>(null);
  const [sendingCustomEmail, setSendingCustomEmail] = useState<boolean>(false);
  const [customEmailUserId, setCustomEmailUserId] = useState<string>('');
  const [customEmailTo, setCustomEmailTo] = useState<string>('');
  const [customEmailName, setCustomEmailName] = useState<string>('');
  const [customEmailSubject, setCustomEmailSubject] = useState<string>(
    'SBraille v1.0 — Official License & Sign-In Details'
  );
  const [customEmailMessage, setCustomEmailMessage] = useState<string>('');
  const [customEmailIncludeLicense, setCustomEmailIncludeLicense] = useState<boolean>(true);

  // Inline Organization License code editor state
  const [editingLicenseId, setEditingLicenseId] = useState<string | null>(null);
  const [editLicCode, setEditLicCode] = useState<string>('');
  const [editLicExpires, setEditLicExpires] = useState<string>('2028-12-31');

  // Global Braille Rule form state
  const [ruleTableId, setRuleTableId] = useState<string>('ur-pk-g2');
  const [ruleSourceText, setRuleSourceText] = useState<string>('');
  const [ruleDotsInput, setRuleDotsInput] = useState<string>('');
  const [ruleNote, setRuleNote] = useState<string>('');

  // Release Publisher form state
  const [releaseVersionInput, setReleaseVersionInput] = useState<string>('1.0');
  const [releaseNotesInput, setReleaseNotesInput] = useState<string>(
    DEFAULT_ADMIN_SYSTEM_CONFIG.releaseInfo.releaseNotes
  );
  const [publishingRelease, setPublishingRelease] = useState<boolean>(false);

  // Password Change form state
  const [currentPasswordInput, setCurrentPasswordInput] = useState<string>('');
  const [newAdminUsernameInput, setNewAdminUsernameInput] = useState<string>('');
  const [newPasswordInput, setNewPasswordInput] = useState<string>('');
  const [showSecurityPasswords, setShowSecurityPasswords] = useState<boolean>(false);

  const loginHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const dashboardTopHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const unifiedFormHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const allTables = useMemo(() => getAllAvailableTables(), []);

  const parsedRulePreview = useMemo(() => {
    return parseUserDotsInputToAscii(ruleDotsInput);
  }, [ruleDotsInput]);

  const generateEasyRememberCodeClient = useCallback((baseName: string): string => {
    const words = String(baseName || '')
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2);
    let prefix = (words[0] || 'SBRAILLE').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (prefix.length < 3) {
      prefix = `${prefix}SBR`.slice(0, 6);
    }
    const digits = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${digits}`;
  }, []);

  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    return usersList.filter((u) => {
      if (userFilterTab === 'pending-pro' && u.proUpgradeStatus !== 'pending' && u.status !== 'pending-approval') {
        return false;
      }
      if (
        userFilterTab === 'pro-active' &&
        u.profileId !== 'full-access' &&
        u.profileId !== 'personal-free' &&
        u.profileId !== 'custom'
      ) {
        return false;
      }
      if (userFilterTab === 'personal' && u.profileId !== 'personal-trial') {
        return false;
      }
      if (userFilterTab === 'suspended' && u.status !== 'banned' && u.status !== 'expired') {
        return false;
      }
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.fullWhatsapp.toLowerCase().includes(q) ||
        (u.organizationName || '').toLowerCase().includes(q) ||
        (u.accessCode || '').toLowerCase().includes(q) ||
        u.deviceInfo.ipAddress.toLowerCase().includes(q) ||
        u.profileId.toLowerCase().includes(q)
      );
    });
  }, [userFilterTab, userSearchQuery, usersList]);

  const announcePolite = useCallback((msg: string) => {
    setLiveStatusMessage(msg);
    screenReader.announce(msg, 'polite');
  }, []);

  const announceAssertive = useCallback((msg: string) => {
    setLiveAlertMessage(msg);
    screenReader.announce(msg, 'assertive');
  }, []);

  const jumpToSection = useCallback(
    (section: (typeof ADMIN_SECTIONS)[number]) => {
      const el = document.getElementById(section.headingId);
      if (el instanceof HTMLElement) {
        el.focus();
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      announcePolite(`Jumped to Section ${section.number}: ${section.label}.`);
    },
    [announcePolite]
  );

  // Check server auth status on mount
  const fetchAuthStatus = useCallback(async () => {
    setAuthStatusLoading(true);
    try {
      const res = await fetch('/api/admin/auth-status', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const isUnclaimed = !data.envConfigured && !data.claimed;
        setNeedsFirstRunClaim(isUnclaimed);
      }
    } catch {
      // Keep default login screen
    } finally {
      setAuthStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  useEffect(() => {
    if (!sessionToken && !authStatusLoading) {
      setTimeout(() => {
        loginHeadingRef.current?.focus();
      }, 80);
    }
  }, [sessionToken, authStatusLoading]);

  const persistAdminVaultToLocalStorage = useCallback(
    (vaultList: RegisteredSBrailleUser[], deletedIds?: string[]) => {
      try {
        const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds : []);
        const rawExisting = localStorage.getItem('sbraille_v1_admin_users_vault');
        const parsedExisting = rawExisting ? JSON.parse(rawExisting) : [];
        const existingList: RegisteredSBrailleUser[] = Array.isArray(parsedExisting) ? parsedExisting : [];
        const map = new Map<string, RegisteredSBrailleUser>();

        for (const item of existingList) {
          if (item && item.id && !deletedSet.has(item.id)) {
            map.set(item.id, item);
          }
        }
        for (const item of vaultList) {
          if (item && item.id && !deletedSet.has(item.id)) {
            const prev = map.get(item.id);
            map.set(item.id, {
              ...prev,
              ...item,
              passwordSalt: item.passwordSalt || prev?.passwordSalt,
              passwordHash: item.passwordHash || prev?.passwordHash,
            });
          }
        }
        localStorage.setItem('sbraille_v1_admin_users_vault', JSON.stringify(Array.from(map.values())));
      } catch {
        // Ignore storage error
      }
    },
    []
  );

  const fetchDashboardData = useCallback(
    async (token: string, silent = false) => {
      if (!silent) setDashboardLoading(true);
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });
        if (res.status === 401) {
          setSessionToken(null);
          try {
            sessionStorage.removeItem('sbraille_admin_session_v1');
          } catch {
            // Ignore storage errors
          }
          announceAssertive('Admin session expired. Please sign in again.');
          return;
        }
        if (!res.ok) {
          throw new Error('Failed to load admin dashboard data.');
        }
        const data = await res.json();
        if (data.config) {
          setConfig({
            ...DEFAULT_ADMIN_SYSTEM_CONFIG,
            ...data.config,
            emailSettings: {
              ...DEFAULT_ADMIN_EMAIL_SETTINGS,
              ...(data.config.emailSettings || {}),
            },
            profileTemplates: {
              ...DEFAULT_USER_PROFILE_TEMPLATES,
              ...(data.config.profileTemplates || {}),
            },
          });
          setReleaseVersionInput(data.config.releaseInfo?.version || '1.0');
          setReleaseNotesInput(data.config.releaseInfo?.releaseNotes || '');
          onPublicConfigUpdated?.(data.config);
        }
        if (data.telemetry) setTelemetry(data.telemetry);
        if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);

        let finalUsers: RegisteredSBrailleUser[] = Array.isArray(data.users) ? data.users : [];
        let finalVault: RegisteredSBrailleUser[] = Array.isArray(data.usersVault) ? data.usersVault : finalUsers;
        const deletedIds: string[] = Array.isArray(data.deletedUserIds) ? data.deletedUserIds : [];
        const deletedSet = new Set(deletedIds);

        // Check if Admin browser vault has users that need to be synced back after a stateless container restart
        try {
          const rawCachedVault = localStorage.getItem('sbraille_v1_admin_users_vault');
          const rawLocalVault = localStorage.getItem('sbraille_v1_local_accounts_vault');
          const combinedLocal: RegisteredSBrailleUser[] = [
            ...(rawCachedVault ? JSON.parse(rawCachedVault) : []),
            ...(rawLocalVault ? JSON.parse(rawLocalVault) : []),
          ].filter((u) => u && typeof u === 'object' && u.id && !deletedSet.has(u.id));

          const serverIds = new Set(finalUsers.map((u) => u.id));
          const hasMissingOnServer = combinedLocal.some((u) => !serverIds.has(u.id) && !u.isMasterAccount);
          if (hasMissingOnServer && combinedLocal.length > 0) {
            const syncRes = await fetch('/api/admin/sync-vault', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ usersVault: combinedLocal }),
            });
            const syncData = await syncRes.json().catch(() => null);
            if (syncRes.ok && syncData && Array.isArray(syncData.users)) {
              finalUsers = syncData.users;
              finalVault = Array.isArray(syncData.usersVault) ? syncData.usersVault : syncData.users;
              if (syncData.telemetry) setTelemetry(syncData.telemetry);
            }
          }
        } catch {
          // Ignore vault sync error
        }

        setUsersList((prev) => mergeUsersWithCloudDirectory(finalUsers, prev));
        persistAdminVaultToLocalStorage(finalVault, deletedIds);

        if (Array.isArray(data.files24h)) setFiles24hList(data.files24h);
        if (Array.isArray(data.emailAlerts)) setEmailAlertsList(data.emailAlerts);
        if (!silent) {
          announcePolite('Unified SBraille Admin Control Panel refreshed.');
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Could not load admin dashboard.';
        announceAssertive(msg);
      } finally {
        if (!silent) setDashboardLoading(false);
      }
    },
    [announceAssertive, announcePolite, onPublicConfigUpdated, persistAdminVaultToLocalStorage]
  );

  const syncPermanentCloudDirectory = useCallback(
    async (fbUser: FirebaseAuthUser, silent = false) => {
      if (!fbUser || !fbUser.emailVerified) return;
      setCloudSyncBusy(true);
      try {
        const snapshot = await fetchAllCloudUsersForAdmin(fbUser);
        setCloudCounts({
          directory: snapshot.directoryCount,
          grants: snapshot.grantsCount,
          legacy: snapshot.legacyOnlyCount,
        });
        let mergedUsers: RegisteredSBrailleUser[] = [];
        setUsersList((prev) => {
          mergedUsers = mergeUsersWithCloudDirectory(prev, snapshot.users);
          return mergedUsers;
        });
        if (mergedUsers.length > 0) {
          persistAdminVaultToLocalStorage(mergedUsers, []);
          if (sessionToken) {
            try {
              const syncRes = await fetch('/api/admin/sync-vault', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${sessionToken}`,
                },
                body: JSON.stringify({ usersVault: mergedUsers }),
              });
              const syncData = await syncRes.json().catch(() => null);
              if (syncRes.ok && syncData?.telemetry) {
                setTelemetry(syncData.telemetry);
              }
            } catch {
              // Server mirror is optional; Firestore remains permanent source of truth
            }
          }
        }
        const msg = `Permanent cloud directory synced: ${snapshot.directoryCount} directory accounts, ${snapshot.grantsCount} permanent license grants${
          snapshot.legacyOnlyCount > 0 ? `, ${snapshot.legacyOnlyCount} previous cloud profiles` : ''
        }.`;
        setCloudSyncStatus(msg);
        if (!silent) announcePolite(msg);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not sync permanent cloud directory. Please check your connection.';
        setCloudSyncStatus(msg);
        if (!silent) announceAssertive(msg);
      } finally {
        setCloudSyncBusy(false);
      }
    },
    [announceAssertive, announcePolite, persistAdminVaultToLocalStorage, sessionToken]
  );

  // Watch Firebase Auth so the Admin Google account auto-connects permanently across reloads
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser || !fbUser.emailVerified) {
        setCloudAdminUser(null);
        setCloudAdminVerified(false);
        return;
      }
      const verified = await isVerifiedAdminFirebaseUser(fbUser);
      setCloudAdminUser(fbUser);
      setCloudAdminVerified(verified);
      if (verified && sessionToken) {
        void syncPermanentCloudDirectory(fbUser, true);
      }
    });
    return () => unsubscribe();
  }, [sessionToken, syncPermanentCloudDirectory]);

  const handleConnectAdminCloudAccount = async () => {
    setCloudSyncBusy(true);
    setCloudSyncStatus('');
    try {
      const fbUser = await signInWithGoogleForCloudSync();
      const verified = await isVerifiedAdminFirebaseUser(fbUser);
      setCloudAdminUser(fbUser);
      setCloudAdminVerified(verified);
      if (!verified) {
        const msg = `Signed in as ${fbUser.email || 'unknown account'}, which is not an Administrator email. Please sign in with akabbraillepress@gmail.com or rjssz@live.com.`;
        setCloudSyncStatus(msg);
        announceAssertive(msg);
        return;
      }
      await syncPermanentCloudDirectory(fbUser, false);
    } catch (err: unknown) {
      const msg = friendlyFirebaseAuthError(err);
      setCloudSyncStatus(msg);
      announceAssertive(msg);
    } finally {
      setCloudSyncBusy(false);
    }
  };

  const handleConnectAdminCloudWithEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailClean = cloudEmailInput.trim().toLowerCase();
    if (!emailClean || !cloudPasswordInput) {
      announceAssertive('Please enter your Admin email address and Firebase password.');
      return;
    }
    setCloudSyncBusy(true);
    setCloudSyncStatus('');
    try {
      const fbUser = await signInWithEmailPassword(emailClean, cloudPasswordInput);
      setCloudPasswordInput('');
      if (!fbUser.emailVerified) {
        const msg = `Please verify ${emailClean} in your inbox first, then try connecting again.`;
        setCloudSyncStatus(msg);
        announceAssertive(msg);
        return;
      }
      const verified = await isVerifiedAdminFirebaseUser(fbUser);
      setCloudAdminUser(fbUser);
      setCloudAdminVerified(verified);
      if (!verified) {
        const msg = `Signed in as ${fbUser.email || emailClean}, which is not an Administrator email. Please use akabbraillepress@gmail.com or rjssz@live.com.`;
        setCloudSyncStatus(msg);
        announceAssertive(msg);
        return;
      }
      setCloudEmailOpen(false);
      await syncPermanentCloudDirectory(fbUser, false);
    } catch (err: unknown) {
      const msg = friendlyFirebaseAuthError(err);
      setCloudSyncStatus(msg);
      announceAssertive(msg);
    } finally {
      setCloudSyncBusy(false);
    }
  };

  const handleBulkImportEmailsToCloud = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudAdminUser || !cloudAdminVerified) {
      announceAssertive('Please connect your Admin Google account first to import users permanently.');
      return;
    }
    if (!cloudImportEmails.trim()) {
      announceAssertive('Please paste at least one email address copied from Firebase Authentication.');
      return;
    }
    setCloudImporting(true);
    try {
      const result = await batchImportEmailsToCloudDirectory(cloudImportEmails, {
        profileId: cloudImportProfile,
        durationValue: cloudImportDurationVal,
        durationUnit: cloudImportDurationUnit,
        adminEmail: cloudAdminUser.email || 'akabbraillepress@gmail.com',
        adminNotes: cloudImportNotes.trim(),
      });
      await syncPermanentCloudDirectory(cloudAdminUser, true);
      setCloudImportEmails('');
      setCloudImportNotes('');
      const planLabel = cloudImportProfile === 'full-access' ? 'Full Pro' : 'Personal Edition';
      const skipNote =
        result.skippedEmails.length > 0
          ? ` Skipped ${result.skippedEmails.length} invalid entry(ies).`
          : '';
      const msg = `Permanently saved ${result.importedCount} user(s) to Firestore on ${planLabel}.${skipNote}`;
      setCloudSyncStatus(msg);
      announcePolite(msg);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Bulk import failed. Please try again.';
      setCloudSyncStatus(msg);
      announceAssertive(msg);
    } finally {
      setCloudImporting(false);
    }
  };

  // Automatically restore admin session when toggled ON from Welcome Screen after admin sign-in
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('sbraille_admin_session_v1');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.token === 'string' && parsed.token.trim()) {
        setSessionToken(parsed.token);
        setAdminUsername(parsed.username || 'sbraille');
        setNewAdminUsernameInput(parsed.username || 'sbraille');
        setSessionExpiresAt(parsed.expiresAt || null);
        void fetchDashboardData(parsed.token, true);
      }
    } catch {
      // Ignore storage parse errors
    }
  }, [fetchDashboardData]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const trimmedUser = usernameInput.trim();
    if (!trimmedUser || !passwordInput) {
      const errMsg = 'Error: Please enter both administrator username and password.';
      setAuthError(errMsg);
      announceAssertive(errMsg);
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = needsFirstRunClaim ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUser,
          password: passwordInput,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 412 && data.needsClaim) {
        setNeedsFirstRunClaim(true);
        const msg =
          'First-run administrator setup detected. Press Sign In again to activate and lock your credentials.';
        setAuthError(msg);
        announceAssertive(msg);
        return;
      }

      if (res.status === 409 && needsFirstRunClaim) {
        setNeedsFirstRunClaim(false);
        const msg = 'Admin account is already activated. Please press Sign In again.';
        setAuthError(msg);
        announceAssertive(msg);
        return;
      }

      if (!res.ok || !data.token) {
        const errMsg = data.error || 'Authentication failed. Please check your username and password.';
        setAuthError(errMsg);
        announceAssertive(errMsg);
        return;
      }

      setPasswordInput('');
      setNeedsFirstRunClaim(false);
      setSessionToken(data.token);
      setAdminUsername(data.username || trimmedUser);
      setNewAdminUsernameInput(data.username || trimmedUser);
      setSessionExpiresAt(data.expiresAt || null);
      try {
        sessionStorage.setItem(
          'sbraille_admin_session_v1',
          JSON.stringify({
            token: data.token,
            username: data.username || trimmedUser,
            expiresAt: data.expiresAt || null,
          })
        );
      } catch {
        // Ignore storage restrictions
      }

      announcePolite(
        `Welcome ${data.username || trimmedUser}. Unified SBraille Admin Control Panel loaded. All 7 control sections are on this single page.`
      );
      await fetchDashboardData(data.token, true);
      setTimeout(() => {
        dashboardTopHeadingRef.current?.focus();
      }, 100);
    } catch {
      const errMsg = 'Network error while contacting SBraille Admin authentication server.';
      setAuthError(errMsg);
      announceAssertive(errMsg);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = useCallback(async () => {
    const token = sessionToken;
    setSessionToken(null);
    setUsernameInput('');
    setPasswordInput('');
    try {
      sessionStorage.removeItem('sbraille_admin_session_v1');
    } catch {
      // Ignore storage errors
    }
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    announcePolite('Signed out of SBraille Admin Control Panel.');
    fetchAuthStatus();
  }, [announcePolite, fetchAuthStatus, sessionToken]);

  const handleSaveAllPolicies = useCallback(async () => {
    if (!sessionToken) return;
    setSavingConfig(true);
    setLiveAlertMessage('');
    try {
      const [res1, res2, res3] = await Promise.all([
        fetch('/api/admin/config', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            licensing: config.licensing,
            brailleDefaults: config.brailleDefaults,
            hardwareDefaults: config.hardwareDefaults,
            audioAndBroadcast: config.audioAndBroadcast,
            securityPolicy: config.securityPolicy,
          }),
        }),
        fetch('/api/admin/profile-templates', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            requireWelcomeScreenGate: config.requireWelcomeScreenGate,
            alertRecipientEmail: config.alertRecipientEmail,
            profileTemplates: config.profileTemplates,
          }),
        }),
        fetch('/api/admin/email/settings', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            alertRecipientEmail: config.alertRecipientEmail,
            ...(config.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
            verifyConnection: false,
          }),
        }),
      ]);

      const data1 = await res1.json().catch(() => ({}));
      const data2 = await res2.json().catch(() => ({}));
      const data3 = await res3.json().catch(() => ({}));
      if (!res1.ok || !res2.ok || !res3.ok) {
        throw new Error(
          data1.error || data2.error || data3.error || 'Could not save administrator configuration.'
        );
      }
      const mergedConfig = data3.config || data2.config || data1.config;
      if (mergedConfig) {
        setConfig((prev) => ({
          ...prev,
          ...mergedConfig,
          emailSettings: {
            ...DEFAULT_ADMIN_EMAIL_SETTINGS,
            ...(mergedConfig.emailSettings || prev.emailSettings || {}),
          },
        }));
        onPublicConfigUpdated?.(mergedConfig);
      }
      if (data3.telemetry) setTelemetry(data3.telemetry);
      if (Array.isArray(data3.auditLog || data2.auditLog)) {
        setAuditLog(data3.auditLog || data2.auditLog);
      }
      announcePolite('All SBraille administrator settings, email providers, profiles, and policies saved immediately.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error saving configuration.';
      announceAssertive(msg);
    } finally {
      setSavingConfig(false);
    }
  }, [announceAssertive, announcePolite, config, onPublicConfigUpdated, sessionToken]);

  const handleSaveEmailProviderSettings = useCallback(
    async (
      verifyOption: boolean | 'brevo' | 'resend' | 'smtp' = false,
      clearFlags?: {
        clearBrevoApiKey?: boolean;
        clearResendApiKey?: boolean;
        clearSmtpPass?: boolean;
      }
    ) => {
      if (!sessionToken || savingEmailSettings) return;
      setSavingEmailSettings(true);
      setSmtpVerifyFeedback(null);
      try {
        const emailCfg = config.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS;
        const verifyProvider =
          typeof verifyOption === 'string'
            ? verifyOption
            : verifyOption === true
            ? 'smtp'
            : undefined;
        const res = await fetch('/api/admin/email/settings', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            alertRecipientEmail: config.alertRecipientEmail || 'rjssz@live.com',
            ...emailCfg,
            ...(clearFlags || {}),
            verifyConnection: verifyOption === true,
            ...(verifyProvider ? { verifyProvider } : {}),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Could not save email provider settings.');
        }
        if (data.config) {
          setConfig((prev) => ({
            ...prev,
            ...data.config,
            emailSettings: {
              ...DEFAULT_ADMIN_EMAIL_SETTINGS,
              ...(data.config.emailSettings || {}),
            },
          }));
        }
        if (data.telemetry) setTelemetry(data.telemetry);
        if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
        if (data.smtpVerifyMessage) {
          setSmtpVerifyFeedback({
            ok: Boolean(data.smtpVerifyOk),
            message: data.smtpVerifyMessage,
          });
          if (data.smtpVerifyOk) {
            announcePolite(data.smtpVerifyMessage);
          } else {
            announceAssertive(data.smtpVerifyMessage);
          }
        } else {
          announcePolite(
            `Email delivery settings saved. Active engine: ${
              data.telemetry?.emailProviderStatus?.activeProviderLabel || 'Multi-Engine Relay'
            }.`
          );
        }
      } catch (err: unknown) {
        announceAssertive(
          err instanceof Error ? err.message : 'Failed to save email delivery settings.'
        );
      } finally {
        setSavingEmailSettings(false);
      }
    },
    [
      announceAssertive,
      announcePolite,
      config.alertRecipientEmail,
      config.emailSettings,
      savingEmailSettings,
      sessionToken,
    ]
  );

  const handleExportUsersCsv = useCallback(() => {
    const header = [
      'Full Name',
      'Username',
      'Email',
      'Email Confirmed',
      'WhatsApp',
      'Account Type',
      'Organization',
      'Active Plan',
      'Pro Upgrade Status',
      'Account Status',
      'Reference Code',
      'Duration',
      'Expires At',
      'Created At',
      'Last Active At',
      'IP Address',
    ];
    const escapeCsv = (val: unknown) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = usersList.map((u) =>
      [
        u.fullName,
        `@${u.username || ''}`,
        u.email,
        u.emailVerified !== false ? 'Yes' : 'No',
        u.fullWhatsapp,
        u.accountType || 'Individual / Personal',
        u.organizationName || '',
        u.profileId,
        u.proUpgradeStatus || 'none',
        u.status,
        u.accessCode || '',
        u.durationUnit === 'unlimited' ? 'Unlimited' : `${u.durationValue} ${u.durationUnit}`,
        u.accessExpiresAt || 'Never',
        u.createdAt,
        u.lastActiveAt,
        u.deviceInfo?.ipAddress || '',
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csvContent = [header.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    forceBrowserFileDownload(blob, `SBraille_Registered_Users_${new Date().toISOString().slice(0, 10)}.csv`);
    announcePolite(`Exported ${usersList.length} registered SBraille user accounts to CSV.`);
  }, [announcePolite, usersList]);

  const handleOneClickToggleSubscription = useCallback(
    async (explicitEnabled?: boolean) => {
      if (!sessionToken || togglingSubscription) return;
      setTogglingSubscription(true);
      setLiveAlertMessage('');
      try {
        const res = await fetch('/api/admin/toggle-subscription', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify(
            typeof explicitEnabled === 'boolean' ? { enabled: explicitEnabled } : {}
          ),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Could not toggle subscription mode.');
        }
        const nextGate = Boolean(data.requireWelcomeScreenGate);
        if (data.config) {
          setConfig((prev) => ({
            ...prev,
            ...data.config,
            requireWelcomeScreenGate: nextGate,
          }));
          onPublicConfigUpdated?.(data.config);
        } else {
          setConfig((prev) => {
            const updated = { ...prev, requireWelcomeScreenGate: nextGate };
            onPublicConfigUpdated?.(updated);
            return updated;
          });
        }
        if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
        announcePolite(
          nextGate
            ? 'Subscription & Welcome Screen turned ON. Users now sign in or choose Personal Use Only on the Welcome Screen.'
            : 'Subscription turned OFF with 1 click. Welcome Screen is now skipped and SBraille opens directly in the clean layout without account.'
        );
      } catch (err: unknown) {
        announceAssertive(
          err instanceof Error ? err.message : 'Failed to toggle subscription mode.'
        );
      } finally {
        setTogglingSubscription(false);
      }
    },
    [announceAssertive, announcePolite, onPublicConfigUpdated, sessionToken, togglingSubscription]
  );

  const handleSendTestEmail = useCallback(async () => {
    if (!sessionToken || sendingTestEmail) return;
    setSendingTestEmail(true);
    try {
      const res = await fetch('/api/admin/email/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          toEmail: config.alertRecipientEmail || 'rjssz@live.com',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not send test verification email.');
      if (Array.isArray(data.emailAlerts)) setEmailAlertsList(data.emailAlerts);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      const alertRec = data.emailAlert || data.alert;
      const delivered = (data.deliveryStatus || alertRec?.deliveryStatus) === 'dispatched';
      if (delivered) {
        const msg = `Test email delivered to ${config.alertRecipientEmail || 'rjssz@live.com'} via ${
          data.providerUsed || alertRec?.providerUsed || 'configured email provider'
        }.`;
        setSmtpVerifyFeedback({ ok: true, message: msg });
        announcePolite(msg);
      } else {
        const msg = `Test email was saved in the Admin Outbox (not sent to inbox yet). ${
          alertRec?.deliveryDetail || 'Add a Brevo API key below to enable live delivery.'
        }`;
        setSmtpVerifyFeedback({ ok: false, message: msg });
        announceAssertive(msg);
      }
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Test email failed.');
    } finally {
      setSendingTestEmail(false);
    }
  }, [announceAssertive, announcePolite, config.alertRecipientEmail, sendingTestEmail, sessionToken]);

  const handleRetryEmailAlert = useCallback(
    async (alertId: string) => {
      if (!sessionToken || retryingEmailId) return;
      setRetryingEmailId(alertId);
      try {
        const res = await fetch(`/api/admin/email/retry/${encodeURIComponent(alertId)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not re-send email.');
        if (Array.isArray(data.emailAlerts)) setEmailAlertsList(data.emailAlerts);
        if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
        const alertRec = data.emailAlert || data.alert;
        announcePolite(
          `Re-dispatched email "${alertRec?.subject || ''}". ${alertRec?.deliveryDetail || ''}`
        );
      } catch (err: unknown) {
        announceAssertive(err instanceof Error ? err.message : 'Email retry failed.');
      } finally {
        setRetryingEmailId(null);
      }
    },
    [announceAssertive, announcePolite, retryingEmailId, sessionToken]
  );

  const handleSendCustomEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken || sendingCustomEmail) return;
    if (!customEmailTo.trim() && !customEmailUserId) {
      announceAssertive('Please select a user or enter a recipient email address.');
      return;
    }
    if (!customEmailMessage.trim()) {
      announceAssertive('Please enter a message body for the email.');
      return;
    }
    setSendingCustomEmail(true);
    try {
      const res = await fetch('/api/admin/email/send-custom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          userId: customEmailUserId || undefined,
          toEmail: customEmailTo.trim(),
          recipientName: customEmailName.trim(),
          subject: customEmailSubject.trim(),
          message: customEmailMessage.trim(),
          messageBody: customEmailMessage.trim(),
          includeLicenseSummary: customEmailIncludeLicense,
          includeLicenseDetails: customEmailIncludeLicense,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not dispatch custom email.');
      if (Array.isArray(data.emailAlerts)) setEmailAlertsList(data.emailAlerts);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      const alertRec = data.emailAlert || data.alert;
      setCustomEmailMessage('');
      announcePolite(
        `Dispatched official email "${alertRec?.subject || customEmailSubject}" to ${
          customEmailTo || 'recipient'
        } and ${config.alertRecipientEmail || 'rjssz@live.com'}. ${alertRec?.deliveryDetail || ''}`
      );
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Failed to send custom email.');
    } finally {
      setSendingCustomEmail(false);
    }
  };

  // Global keyboard shortcuts inside Unified Admin Panel (Alt+1..Alt+7, Alt+B, Alt+S, Alt+R, Alt+L)
  useEffect(() => {
    if (!sessionToken) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const key = e.key.toLowerCase();
      if (key >= '1' && key <= '7') {
        e.preventDefault();
        const idx = parseInt(key, 10) - 1;
        if (ADMIN_SECTIONS[idx]) {
          jumpToSection(ADMIN_SECTIONS[idx]);
        }
      } else if (key === 'b') {
        e.preventDefault();
        handleOneClickToggleSubscription();
      } else if (key === 's') {
        e.preventDefault();
        handleSaveAllPolicies();
      } else if (key === 'r') {
        e.preventDefault();
        fetchDashboardData(sessionToken);
      } else if (key === 'l') {
        e.preventDefault();
        handleLogout();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    fetchDashboardData,
    handleLogout,
    handleOneClickToggleSubscription,
    handleSaveAllPolicies,
    jumpToSection,
    sessionToken,
  ]);

  // ============================================================================
  // Unified Single Complete Form Handlers (Create/Edit User, Password, Pro Upgrade, Features, Limits & Org License)
  // ============================================================================
  const resetUnifiedFormToNewUser = useCallback(() => {
    const templates = config.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
    const tpl = templates['full-access'] || DEFAULT_USER_PROFILE_TEMPLATES['full-access'];
    setEditingUserId(null);
    setUnifiedFullName('');
    setUnifiedUsername('');
    setUnifiedUsernameCheckMsg('');
    setUnifiedUsernameAvailable(null);
    setUnifiedPassword('');
    setUnifiedConfirmPassword('');
    setUnifiedEmail('');
    setUnifiedEmailVerified(true);
    setUnifiedCountryCode('+92');
    setUnifiedWhatsapp('');
    setUnifiedAccountType('Individual / Personal');
    setUnifiedOrgName('');
    setUnifiedCityCountry('');
    setUnifiedMessageForShahid('');
    setUnifiedAdminNotes('');
    setUnifiedStatus('active');
    setUnifiedProfileId('full-access');
    setUnifiedProUpgradeStatus('approved');
    setUnifiedDurationValue(tpl.defaultDurationValue || 1);
    setUnifiedDurationUnit(tpl.defaultDurationUnit || 'years');
    setUnifiedAccessCode('');
    setUnifiedIncludeOrgLicense(false);
    setUnifiedOrgPlan('Personal Pro Plan (PKR 50,000/yr)');
    setUnifiedOrgMaxSeats(1);
    setUnifiedOrgExpiresAt('2028-12-31');
    setUnifiedFeatures({ ...tpl.features });
    setUnifiedLimits({ ...tpl.limits });
    setUnifiedResetQuotas(false);
    announcePolite('Switched Unified Admin Form to Create New User / Organization Account mode.');
  }, [announcePolite, config.profileTemplates]);

  const openUserEditor = (user: RegisteredSBrailleUser) => {
    setEditingUserId(user.id);
    setUnifiedFullName(user.fullName || '');
    setUnifiedUsername(user.username || '');
    setUnifiedUsernameCheckMsg('');
    setUnifiedUsernameAvailable(true);
    setUnifiedPassword('');
    setUnifiedConfirmPassword('');
    setUnifiedEmail(user.email || '');
    setUnifiedEmailVerified(user.emailVerified !== false);
    setUnifiedCountryCode(user.countryCode || '+92');
    setUnifiedWhatsapp(user.whatsappNumber || '');
    setUnifiedAccountType(user.accountType || 'Individual / Personal');
    setUnifiedOrgName(user.organizationName || '');
    setUnifiedCityCountry(user.cityCountry || '');
    setUnifiedMessageForShahid(user.messageForShahid || user.proUpgradeMessage || '');
    setUnifiedAdminNotes(user.adminNotes || '');
    setUnifiedStatus(user.status || 'active');
    setUnifiedProfileId(user.profileId || 'personal-trial');
    setUnifiedProUpgradeStatus(
      user.proUpgradeStatus || (user.profileId === 'full-access' ? 'approved' : 'none')
    );
    setUnifiedDurationValue(user.durationValue || 1);
    setUnifiedDurationUnit(user.durationUnit || 'unlimited');
    setUnifiedAccessCode(user.accessCode || generateEasyRememberCodeClient(user.username || user.fullName));
    setUnifiedFeatures({ ...user.features });
    setUnifiedLimits({ ...user.limits });
    setUnifiedResetQuotas(false);

    // Check if user has a linked Organization License in config.licenses
    const linkedLic =
      (user.organizationLicenseId && config.licenses.find((l) => l.id === user.organizationLicenseId)) ||
      (user.accessCode &&
        config.licenses.find((l) => l.code.toLowerCase() === (user.accessCode || '').toLowerCase()));
    if (linkedLic) {
      setUnifiedIncludeOrgLicense(true);
      setUnifiedOrgPlan(linkedLic.plan);
      setUnifiedOrgMaxSeats(linkedLic.maxSeats);
      setUnifiedOrgExpiresAt(linkedLic.expiresAt || '2028-12-31');
      if (!user.organizationName) {
        setUnifiedOrgName(linkedLic.organization);
      }
    } else {
      setUnifiedIncludeOrgLicense(false);
      setUnifiedOrgPlan(user.organizationPlan || 'School / Institute');
      setUnifiedOrgMaxSeats(user.organizationMaxSeats || 25);
      setUnifiedOrgExpiresAt('2028-12-31');
    }

    setTimeout(() => {
      unifiedFormHeadingRef.current?.focus();
      unifiedFormHeadingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);

    announcePolite(
      `Loaded ${user.fullName} (@${user.username || 'user'}) into the Unified Account, Pro Upgrade & Organization License Form.`
    );
  };

  const handleSelectProfilePresetInUnifiedForm = (presetId: UserProfilePresetId) => {
    setUnifiedProfileId(presetId);
    const templates = config.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
    const tpl = templates[presetId] || DEFAULT_USER_PROFILE_TEMPLATES[presetId];
    if (tpl) {
      setUnifiedFeatures({ ...tpl.features });
      setUnifiedLimits({ ...tpl.limits });
      setUnifiedDurationValue(tpl.defaultDurationValue);
      setUnifiedDurationUnit(tpl.defaultDurationUnit);
      if (presetId === 'full-access') {
        setUnifiedProUpgradeStatus('approved');
      }
      announcePolite(`Loaded preset "${tpl.name}" (${tpl.defaultDurationValue} ${tpl.defaultDurationUnit}).`);
    }
  };

  const handleCheckUnifiedUsername = async (rawCandidate?: string) => {
    const target = (typeof rawCandidate === 'string' ? rawCandidate : unifiedUsername).trim();
    if (!target || target.length < 3) {
      setUnifiedUsernameAvailable(false);
      setUnifiedUsernameCheckMsg('Username must be at least 3 characters.');
      return;
    }
    try {
      const qs = new URLSearchParams({ username: target });
      if (editingUserId) qs.set('excludeUserId', editingUserId);
      const res = await fetch(`/api/user/check-username?${qs.toString()}`);
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        setUnifiedUsername(data.normalized || target.toLowerCase());
        setUnifiedUsernameAvailable(Boolean(data.available));
        setUnifiedUsernameCheckMsg(data.message || '');
        announcePolite(data.message || 'Checked username availability.');
      }
    } catch {
      setUnifiedUsernameCheckMsg('Could not check username.');
    }
  };

  const handleSubmitUnifiedAccountForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSavingUnifiedAccount(true);
    try {
      const res = await fetch('/api/admin/unified-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          userId: editingUserId || undefined,
          fullName: unifiedFullName.trim(),
          username: unifiedUsername.trim(),
          password: unifiedPassword,
          confirmPassword: unifiedConfirmPassword,
          email: unifiedEmail.trim(),
          emailVerified: unifiedEmailVerified,
          countryCode: unifiedCountryCode.trim(),
          whatsappNumber: unifiedWhatsapp.trim(),
          accountType: unifiedAccountType,
          organizationName: unifiedOrgName.trim(),
          cityCountry: unifiedCityCountry.trim(),
          messageForShahid: unifiedMessageForShahid.trim(),
          adminNotes: unifiedAdminNotes.trim(),
          status: unifiedStatus,
          profileId: unifiedProfileId,
          proUpgradeStatus: unifiedProUpgradeStatus,
          durationValue: unifiedDurationValue,
          durationUnit: unifiedDurationUnit,
          accessCode: unifiedAccessCode.trim(),
          includeOrganizationLicense: unifiedIncludeOrgLicense,
          organizationPlan: unifiedOrgPlan,
          organizationMaxSeats: unifiedOrgMaxSeats,
          organizationExpiresAt: unifiedOrgExpiresAt,
          features: unifiedFeatures,
          limits: unifiedLimits,
          resetDailyQuotas: unifiedResetQuotas,
          sendNotificationEmail: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save unified account & license.');
      if (Array.isArray(data.users)) setUsersList(data.users);
      if (Array.isArray(data.usersVault || data.users)) {
        persistAdminVaultToLocalStorage(data.usersVault || data.users, data.deletedUserIds);
      }
      if (data.config) setConfig(data.config);
      if (Array.isArray(data.emailAlerts)) setEmailAlertsList(data.emailAlerts);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);

      setUnifiedPassword('');
      setUnifiedConfirmPassword('');
      if (data.user) {
        setEditingUserId(data.user.id);
        setUnifiedAccessCode(data.user.accessCode || '');
        if (cloudAdminUser && cloudAdminVerified) {
          void saveAdminUserToCloudDirectory(
            data.user as RegisteredSBrailleUser,
            cloudAdminUser.email || 'akabbraillepress@gmail.com'
          ).catch(() => {});
        }
      }
      announcePolite(
        `Saved complete account (@${data.user?.username || unifiedUsername}), Pro status (${
          data.user?.proUpgradeStatus || unifiedProUpgradeStatus
        }), and license details for ${data.user?.fullName || unifiedFullName}. Dispatched official email to both ${
          data.user?.email || unifiedEmail
        } and ${config.alertRecipientEmail || 'rjssz@live.com'}.`
      );
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Failed to save unified account.');
    } finally {
      setSavingUnifiedAccount(false);
    }
  };

  const handleQuickApproveUserPreset = async (
    user: RegisteredSBrailleUser,
    presetId: UserProfilePresetId,
    durationVal: number,
    durationUnit: AccessDurationUnit
  ) => {
    if (!sessionToken) return;
    const templates = config.profileTemplates || DEFAULT_USER_PROFILE_TEMPLATES;
    const tpl = templates[presetId] || DEFAULT_USER_PROFILE_TEMPLATES[presetId];
    try {
      const res = await fetch('/api/admin/unified-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          userId: user.id,
          fullName: user.fullName,
          username: user.username || user.email.split('@')[0],
          email: user.email,
          emailVerified: true,
          countryCode: user.countryCode,
          whatsappNumber: user.whatsappNumber,
          accountType: user.accountType,
          organizationName: user.organizationName,
          cityCountry: user.cityCountry,
          messageForShahid: user.messageForShahid,
          status: 'active',
          profileId: presetId,
          proUpgradeStatus: presetId === 'full-access' ? 'approved' : 'none',
          durationValue: durationVal,
          durationUnit,
          accessCode: user.accessCode,
          features: tpl.features,
          limits: tpl.limits,
          resetDailyQuotas: true,
          sendNotificationEmail: true,
          adminNotes: `Approved with ${tpl.name} (${
            durationUnit === 'unlimited' ? 'Unlimited Lifetime' : `${durationVal} ${durationUnit}`
          })`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not approve user.');
      if (Array.isArray(data.users)) setUsersList(data.users);
      if (Array.isArray(data.usersVault || data.users)) {
        persistAdminVaultToLocalStorage(data.usersVault || data.users, data.deletedUserIds);
      }
      if (Array.isArray(data.emailAlerts)) setEmailAlertsList(data.emailAlerts);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      if (data.user && cloudAdminUser && cloudAdminVerified) {
        void saveAdminUserToCloudDirectory(
          data.user as RegisteredSBrailleUser,
          cloudAdminUser.email || 'akabbraillepress@gmail.com'
        ).catch(() => {});
      }
      if (editingUserId === user.id && data.user) {
        openUserEditor(data.user);
      }
      announcePolite(
        `Approved ${user.fullName} (@${user.username}) for ${tpl.name} (${
          durationUnit === 'unlimited' ? 'Unlimited Lifetime duration' : `${durationVal} ${durationUnit}`
        }). Official confirmation email sent to ${user.email} and ${config.alertRecipientEmail || 'rjssz@live.com'}.`
      );
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Approval failed.');
    }
  };

  const handleSendLicenseEmailToUserAndAdmin = async (user: RegisteredSBrailleUser) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/send-license-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          customNote: user.adminNotes || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not dispatch license email.');
      if (Array.isArray(data.emailAlerts)) setEmailAlertsList(data.emailAlerts);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      announcePolite(
        `Dispatched official account & license email (@${user.username || ''}) to both ${user.email} and ${
          config.alertRecipientEmail || 'rjssz@live.com'
        }.`
      );
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Failed to send license email.');
    }
  };

  const handleResetUserDailyQuotas = async (user: RegisteredSBrailleUser) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          resetDailyQuotas: true,
          sendNotificationEmail: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not reset daily quotas.');
      if (Array.isArray(data.users)) setUsersList(data.users);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      announcePolite(`Reset today's export and embossing daily page quotas to 0 for ${user.fullName}.`);
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Failed to reset daily quotas.');
    }
  };

  const handleBanOrUnbanUser = async (user: RegisteredSBrailleUser, unban: boolean) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/ban`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: unban
          ? JSON.stringify({ unban: true })
          : JSON.stringify({
              value: banValue,
              unit: banUnit,
              reason: banReason,
            }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update ban status.');
      if (Array.isArray(data.users)) setUsersList(data.users);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      announcePolite(
        unban
          ? `Unbanned ${user.fullName}. Access restored immediately.`
          : `Temporarily banned ${user.fullName} for ${banValue} ${banUnit}.`
      );
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Ban operation failed.');
    }
  };

  const handleRemoveUserCompletely = async (user: RegisteredSBrailleUser) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not remove user.');
      if (Array.isArray(data.users)) setUsersList(data.users);
      if (cloudAdminUser && cloudAdminVerified) {
        void deleteAdminUserFromCloudDirectory(user).catch(() => {});
      }
      try {
        for (const key of ['sbraille_v1_admin_users_vault', 'sbraille_v1_local_accounts_vault']) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              localStorage.setItem(
                key,
                JSON.stringify(parsed.filter((item: { id?: string }) => item && item.id !== user.id))
              );
            }
          }
        }
      } catch {
        // Ignore storage error
      }
      if (Array.isArray(data.usersVault || data.users)) {
        persistAdminVaultToLocalStorage(data.usersVault || data.users, data.deletedUserIds || [user.id]);
      }
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      if (editingUserId === user.id) resetUnifiedFormToNewUser();
      announcePolite(`Permanently removed user ${user.fullName} from SBraille.`);
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Failed to remove user.');
    }
  };

  // ============================================================================
  // 24-Hour User File Retrieval & Download Handlers
  // ============================================================================
  const handleDownloadRetainedFile = (file: RetainedUserFile24h, format: 'txt' | 'brf' | 'brl') => {
    let content = '';
    let ext = 'txt';
    if (format === 'txt') {
      content = file.printText || file.brailleAscii || '';
      ext = 'txt';
    } else if (format === 'brf') {
      content = file.brailleAscii || file.printText || '';
      ext = 'brf';
    } else {
      content = asciiToUnicode(file.brailleAscii || '');
      ext = 'brl';
    }
    const cleanBase = (file.fileName || 'User_Document').replace(/\.[a-z0-9]+$/i, '');
    const outName = `${cleanBase}_${file.userFullName.replace(/[^a-zA-Z0-9_-]/g, '_')}.${ext}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    forceBrowserFileDownload(blob, outName);
    announcePolite(`Retrieved and downloaded "${outName}".`);
  };

  const handleDeleteRetainedFile = async (file: RetainedUserFile24h) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/files-24h/${encodeURIComponent(file.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not delete retained file.');
      if (Array.isArray(data.files24h)) setFiles24hList(data.files24h);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      if (inspectedFile?.id === file.id) setInspectedFile(null);
      announcePolite(`Deleted retained file "${file.fileName}".`);
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Error deleting file.');
    }
  };

  // ============================================================================
  // Institutional License Table Actions, Braille Rules, Release, Audio Cache & Password Handlers
  // ============================================================================

  const handleSaveEditedLicenseCode = async (licId: string, orgName: string) => {
    if (!sessionToken) return;
    if (!editLicCode.trim()) {
      announceAssertive('Please enter a non-empty License Code.');
      return;
    }
    try {
      const res = await fetch(`/api/admin/licenses/${encodeURIComponent(licId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          code: editLicCode.trim(),
          expiresAt: editLicExpires.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not customise institutional license code.');
      setConfig((prev) => ({ ...prev, licenses: data.licenses || prev.licenses }));
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      setEditingLicenseId(null);
      announcePolite(`Updated institutional license code to "${editLicCode.trim()}" for ${orgName}.`);
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Error updating license code.');
    }
  };

  const handleToggleLicenseActive = async (id: string, nextActive: boolean, orgName: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/licenses/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ active: nextActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update license status.');
      setConfig((prev) => ({ ...prev, licenses: data.licenses || prev.licenses }));
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      announcePolite(`License for ${orgName} is now ${nextActive ? 'Active' : 'Suspended'}.`);
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Error updating license.');
    }
  };

  const handleDeleteLicense = async (id: string, orgName: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/licenses/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not revoke license.');
      setConfig((prev) => ({ ...prev, licenses: data.licenses || prev.licenses }));
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      announcePolite(`Permanently revoked and deleted license for ${orgName}.`);
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Error deleting license.');
    }
  };

  const handleAddGlobalBrailleRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    const trimmedText = ruleSourceText.trim();
    if (!trimmedText) {
      announceAssertive('Error: Please enter the source word, prefix, or sign to map.');
      return;
    }
    if (!parsedRulePreview.ascii || parsedRulePreview.error) {
      announceAssertive(
        parsedRulePreview.error || 'Error: Please enter valid Braille dot numbers (1 to 6), for example 156 1246 256.'
      );
      return;
    }

    try {
      const res = await fetch('/api/admin/rules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          tableId: ruleTableId,
          text: trimmedText,
          dotsInput: ruleDotsInput.trim(),
          ascii: parsedRulePreview.ascii,
          note: ruleNote.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save global Braille rule.');

      upsertRuleForTable(ruleTableId, {
        print: trimmedText,
        scope: 'always',
        dotsInput: ruleDotsInput.trim(),
        ascii: parsedRulePreview.ascii,
        note: ruleNote.trim() || 'Published via SBraille Admin Panel',
      });

      setConfig((prev) => {
        const next = { ...prev, globalCustomRules: data.globalCustomRules || prev.globalCustomRules };
        onPublicConfigUpdated?.(next);
        return next;
      });
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      setRuleSourceText('');
      setRuleDotsInput('');
      setRuleNote('');
      announcePolite(
        `Published global Braille contraction for "${trimmedText}" with ${parsedRulePreview.dotsLabel} in table ${ruleTableId}.`
      );
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Could not publish Braille rule.');
    }
  };

  const handleDeleteGlobalBrailleRule = async (id: string, textLabel: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/rules/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not remove global Braille rule.');
      setConfig((prev) => {
        const next = { ...prev, globalCustomRules: data.globalCustomRules || prev.globalCustomRules };
        onPublicConfigUpdated?.(next);
        return next;
      });
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      announcePolite(`Removed global Braille contraction rule for "${textLabel}".`);
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Error removing rule.');
    }
  };

  const handlePublishOfflineRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setPublishingRelease(true);
    try {
      const res = await fetch('/api/admin/publish-release', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          version: releaseVersionInput.trim() || '1.0',
          releaseNotes: releaseNotesInput.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not publish new offline release.');
      if (data.releaseInfo) {
        setConfig((prev) => ({ ...prev, releaseInfo: data.releaseInfo }));
      }
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      const pktFormatted = formatPakistanStandardTime(data.releaseInfo?.updatedAt);
      announcePolite(
        `Published new SBraille offline release build ${data.releaseInfo?.buildId} at ${pktFormatted}.`
      );
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Failed to publish offline release.');
    } finally {
      setPublishingRelease(false);
    }
  };

  const handleClearAudioCaches = async () => {
    if (!sessionToken) return;
    try {
      const res = await fetch('/api/admin/clear-audio-cache', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to clear audio cache.');
      if (data.telemetry) setTelemetry(data.telemetry);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      announcePolite('In-memory Welcome, Farewell, and Tour TTS caches cleared successfully.');
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Could not clear audio caches.');
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    if (!currentPasswordInput || !newPasswordInput) {
      announceAssertive('Error: Please enter both your current password and your new password.');
      return;
    }
    if (newPasswordInput.length < 8) {
      announceAssertive('Error: New password must be at least 8 characters long.');
      return;
    }
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          currentPassword: currentPasswordInput,
          newUsername: newAdminUsernameInput.trim() || adminUsername,
          newPassword: newPasswordInput,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update administrator password.');
      if (data.token) setSessionToken(data.token);
      if (data.username) setAdminUsername(data.username);
      if (data.expiresAt) setSessionExpiresAt(data.expiresAt);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      announcePolite('Administrator credentials updated and all older session tokens revoked.');
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Password rotation failed.');
    }
  };

  const handleRevokeAllOtherSessions = async () => {
    if (!sessionToken) return;
    try {
      const res = await fetch('/api/admin/revoke-sessions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not revoke sessions.');
      if (data.token) setSessionToken(data.token);
      if (data.expiresAt) setSessionExpiresAt(data.expiresAt);
      if (Array.isArray(data.auditLog)) setAuditLog(data.auditLog);
      announcePolite('All other active administrator sessions have been revoked immediately.');
    } catch (err: unknown) {
      announceAssertive(err instanceof Error ? err.message : 'Session revocation failed.');
    }
  };

  // ============================================================================
  // Render Unauthenticated Screen (Blind-Accessible Login)
  // ============================================================================
  if (!sessionToken) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-8">
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {liveStatusMessage}
        </div>
        <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
          {liveAlertMessage}
        </div>

        <header role="banner" className="max-w-xl w-full mx-auto pt-4">
          <div className="border-b border-slate-800 pb-4">
            <span className="text-xs font-mono text-emerald-400 block">
              SBraille /controls • Screen Reader Accessible Admin Portal
            </span>
            <h1
              ref={loginHeadingRef}
              tabIndex={-1}
              className="text-2xl sm:text-3xl font-bold text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              SBraille v1.0 Unified Control Panel
            </h1>
          </div>
        </header>

        <main role="main" aria-labelledby="admin-auth-heading" className="max-w-xl w-full mx-auto my-8">
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8">
            <h2 id="admin-auth-heading" className="text-xl font-bold text-emerald-300 mb-2">
              Administrator Sign-In
            </h2>
            <p id="admin-auth-desc" className="text-sm text-slate-300 leading-relaxed mb-6">
              Enter your administrator username and password to open the unified SBraille control page.
            </p>

            {authError && (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-6 p-4 rounded-lg bg-red-950/90 border border-red-500 text-red-100 text-sm font-medium"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} aria-describedby="admin-auth-desc" className="space-y-5" noValidate>
              <div>
                <label htmlFor="admin-username-input" className="block text-sm font-semibold text-slate-100 mb-1.5">
                  Administrator Username (Required)
                </label>
                <input
                  id="admin-username-input"
                  name="username"
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="Enter administrator username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-slate-950 border border-slate-700 text-white text-base focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label htmlFor="admin-password-input" className="block text-sm font-semibold text-slate-100 mb-1.5">
                  Administrator Password (Required)
                </label>
                <div className="flex gap-2">
                  <input
                    id="admin-password-input"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={needsFirstRunClaim ? 'new-password' : 'current-password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter administrator password"
                    className="flex-1 px-4 py-3 rounded-lg bg-slate-950 border border-slate-700 text-white text-base focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password characters' : 'Show password characters'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="px-4 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="submit"
                  disabled={authSubmitting || authStatusLoading}
                  className="flex-1 px-6 py-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-base focus:outline-none focus:ring-4 focus:ring-emerald-400"
                >
                  {authSubmitting ? 'Signing In...' : 'Sign In to Unified Control Panel'}
                </button>
                <button
                  type="button"
                  onClick={onExitToPublicApp}
                  className="px-5 py-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
                >
                  Return to SBraille App
                </button>
              </div>
            </form>
          </section>
        </main>

        <footer role="contentinfo" className="max-w-xl w-full mx-auto text-center text-xs text-slate-400 pb-4 pt-3 border-t border-slate-800">
          <FooterCopyrightUpdates align="center" />
        </footer>
      </div>
    );
  }

  // ============================================================================
  // Render Authenticated ONE-PAGE UNIFIED Blind-First Admin Control Panel
  // ============================================================================
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Skip Link */}
      <a
        href="#admin-main-content"
        onClick={(e) => {
          e.preventDefault();
          const firstHeading = document.getElementById(ADMIN_SECTIONS[0].headingId);
          firstHeading?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-emerald-600 focus:text-white focus:font-bold focus:rounded-lg"
      >
        Skip to Unified Admin Controls
      </a>

      {/* ARIA Live Announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveStatusMessage}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
        {liveAlertMessage}
      </div>

      {/* Top Header Landmark */}
      <header
        role="banner"
        className="bg-slate-900 border-b border-slate-800 px-4 sm:px-8 py-4"
      >
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-400">
              <span>Unified Admin Control Panel (/controls)</span>
              <span aria-hidden="true">·</span>
              <span>Administrator: {adminUsername}</span>
              {sessionExpiresAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Session Valid Until: {formatPakistanStandardTime(sessionExpiresAt)}</span>
                </>
              )}
            </div>
            <h1
              ref={dashboardTopHeadingRef}
              tabIndex={-1}
              className="text-2xl sm:text-3xl font-bold text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              SBraille v1.0 — Unified Administrator Control Panel
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              All controls are on this single page. Use Heading key H (or 2) in your screen reader or press Alt+1
              through Alt+7 to jump to any section. Press Alt+S to Save All Settings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleOneClickToggleSubscription()}
              disabled={togglingSubscription}
              aria-pressed={config.requireWelcomeScreenGate}
              aria-keyshortcuts="Alt+B"
              title="One-click toggle to turn Subscription & Welcome Screen ON or OFF immediately (Alt+B)"
              className={`px-4 py-2.5 rounded-lg font-extrabold text-sm focus:outline-none focus:ring-2 whitespace-nowrap shrink-0 border transition-colors ${
                config.requireWelcomeScreenGate
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 focus:ring-amber-300'
                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-300 focus:ring-sky-300'
              }`}
            >
              {togglingSubscription
                ? 'Switching Subscription...'
                : config.requireWelcomeScreenGate
                ? 'Subscription: ON — Click to Turn OFF (Alt+B)'
                : 'Subscription: OFF (No Account Layout) — Click to Turn ON (Alt+B)'}
            </button>
            <button
              type="button"
              onClick={handleSaveAllPolicies}
              disabled={savingConfig}
              aria-keyshortcuts="Alt+S"
              className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 whitespace-nowrap shrink-0"
            >
              {savingConfig ? 'Saving All Settings...' : 'Save All Settings (Alt+S)'}
            </button>
            <button
              type="button"
              onClick={() => fetchDashboardData(sessionToken)}
              disabled={dashboardLoading}
              aria-keyshortcuts="Alt+R"
              className="px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 whitespace-nowrap shrink-0"
            >
              {dashboardLoading ? 'Refreshing...' : 'Refresh (Alt+R)'}
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={true}
              onClick={onExitToPublicApp}
              className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 border border-emerald-300 font-extrabold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer shadow"
              title="Toggle Admin Panel OFF and return to SBraille Transcriber"
            >
              <span className="w-8 h-4 rounded-full bg-slate-950 p-0.5 flex items-center justify-end">
                <span className="w-3 h-3 rounded-full bg-emerald-400" />
              </span>
              <span>Admin Panel: ON (Click to Toggle OFF)</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-keyshortcuts="Alt+L"
              className="px-3.5 py-2.5 rounded-lg bg-red-900/80 hover:bg-red-800 border border-red-700 text-red-100 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-red-400 whitespace-nowrap shrink-0"
            >
              Sign Out (Alt+L)
            </button>
          </div>
        </div>
      </header>

      {/* Visible Status Confirmation Banner */}
      {(liveStatusMessage || liveAlertMessage) && (
        <div className="bg-slate-900 border-b border-slate-800 px-4 sm:px-8 py-2.5">
          <div className="max-w-7xl mx-auto text-sm font-medium text-emerald-300">
            {liveAlertMessage ? (
              <span className="text-red-300 font-semibold">Alert: {liveAlertMessage}</span>
            ) : (
              <span>Status: {liveStatusMessage}</span>
            )}
          </div>
        </div>
      )}

      {/* Quick-Jump Table of Contents Landmark */}
      <nav
        aria-label="Quick Jump to Control Sections on This Page"
        className="bg-slate-900/60 border-b border-slate-800 px-4 sm:px-8 py-3"
      >
        <div className="max-w-7xl mx-auto flex flex-wrap gap-2" role="list">
          {ADMIN_SECTIONS.map((sec) => (
            <div key={sec.id} role="listitem">
              <button
                type="button"
                onClick={() => jumpToSection(sec)}
                aria-keyshortcuts={sec.shortcut}
                className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400 whitespace-nowrap shrink-0"
              >
                {sec.number}. {sec.label} ({sec.shortcut})
              </button>
            </div>
          ))}
        </div>
      </nav>

      {/* UNIFIED SINGLE-PAGE MAIN CONTENT — All 7 Sections Rendered Together */}
      <main
        id="admin-main-content"
        role="main"
        aria-label="All SBraille Administrator Controls"
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 space-y-10"
      >
        {/* ====================================================================
            SECTION 1: SYSTEM OVERVIEW & OFFLINE STATUS (PKT) (Alt+1)
           ==================================================================== */}
        <section
          aria-labelledby="admin-sec-1-overview"
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5 scroll-mt-16"
        >
          <div className="border-b border-slate-800 pb-3">
            <h2
              id="admin-sec-1-overview"
              tabIndex={-1}
              className="text-xl font-bold text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              1. System Overview, One-Click Subscription Switch &amp; Live Telemetry (PKT — Alt+1)
            </h2>
          </div>

          {/* One-Click Subscription & Welcome Screen Master Toggle Banner */}
          <div
            className={`rounded-xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 ${
              config.requireWelcomeScreenGate
                ? 'bg-emerald-950/40 border-emerald-700/70'
                : 'bg-sky-950/40 border-sky-700/70'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded text-xs font-extrabold uppercase tracking-wide ${
                    config.requireWelcomeScreenGate
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-sky-400 text-slate-950'
                  }`}
                >
                  {config.requireWelcomeScreenGate
                    ? 'Subscription & Welcome Screen: ON'
                    : 'Subscription & Welcome Screen: OFF (Clean Layout Without Account)'}
                </span>
                <span className="text-xs font-mono text-slate-300">
                  Shortcut: Alt+B · Instant 1-Click Switch
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-3xl">
                {config.requireWelcomeScreenGate ? (
                  <>
                    <strong>Subscription Mode is ON:</strong> Users see the Welcome Screen on launch, sign in with their
                    easy code or choose <strong>Personal Use Only</strong>, and see the account status bar at the top.
                  </>
                ) : (
                  <>
                    <strong>Subscription Mode is OFF:</strong> The Welcome Screen is skipped completely and SBraille
                    returns to the clean layout without any account bar or personal-use limits.
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleOneClickToggleSubscription(!config.requireWelcomeScreenGate)}
                disabled={togglingSubscription}
                aria-pressed={config.requireWelcomeScreenGate}
                className={`px-5 py-3 rounded-xl font-extrabold text-sm shadow-lg focus:outline-none focus:ring-2 transition-colors ${
                  config.requireWelcomeScreenGate
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 focus:ring-amber-300'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 focus:ring-emerald-300'
                }`}
              >
                {togglingSubscription
                  ? 'Switching...'
                  : config.requireWelcomeScreenGate
                  ? 'Turn OFF Subscription (Skip Welcome Screen & Remove Account Bar)'
                  : 'Turn ON Subscription (Enable Welcome Screen & Accounts)'}
              </button>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <dt className="text-xs text-slate-400">Server Clock (PKT)</dt>
              <dd className="text-base font-bold text-emerald-300 mt-1">
                {formatPakistanStandardTime(telemetry?.serverTimeIso || new Date().toISOString())}
              </dd>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <dt className="text-xs text-slate-400">Registered Users &amp; Requests</dt>
              <dd className="text-xl font-bold text-white mt-1">
                {usersList.length} Total Users
              </dd>
              <dd className="text-xs text-slate-400 mt-0.5">
                {usersList.filter((u) => u.status === 'pending-approval').length} Pending Approval ·{' '}
                {usersList.filter((u) => u.status === 'banned').length} Banned
              </dd>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <dt className="text-xs text-slate-400">User Files Retained (Last 24h)</dt>
              <dd className="text-xl font-bold text-emerald-300 mt-1">
                {files24hList.length} Files Available
              </dd>
              <dd className="text-xs text-slate-400 mt-0.5">Auto-kept for 24 hours for retrieval</dd>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <dt className="text-xs text-slate-400">Braille Tables &amp; Embossers</dt>
              <dd className="text-base font-bold text-white mt-1">
                {allTables.length} Tables · {EMBOSSER_CATALOG.length} Embossers · {BRAILLE_DISPLAY_CATALOG.length} Displays
              </dd>
              <dd className="text-xs text-slate-400 mt-0.5">
                Latest Build: {formatPakistanStandardTime(config.releaseInfo.updatedAt)}
              </dd>
            </div>
          </dl>
        </section>

        {/* ====================================================================
            SECTION 2: UNIFIED USER ACCOUNT, PRO UPGRADE & ORGANIZATION LICENSE FORM + REGISTERED USERS (Alt+2)
           ==================================================================== */}
        <section
          aria-labelledby="admin-sec-2-users"
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6 scroll-mt-16"
        >
          <div className="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2
                id="admin-sec-2-users"
                tabIndex={-1}
                className="text-xl font-bold text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
              >
                2. Unified User Account, Pro Upgrade &amp; Organization License Form + Registered Users (Alt+2)
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                One single complete form to create a new user account, edit any existing user, check/assign usernames,
                set or reset passwords, approve Pro Upgrade applications, configure allowed features &amp; numeric
                limits, and issue or update Organization / Institutional licenses. Saving automatically emails complete
                details to both the user and <strong>{config.alertRecipientEmail || 'rjssz@live.com'}</strong>.
              </p>
            </div>

            <div className="w-full sm:w-72">
              <label htmlFor="admin-user-search" className="sr-only">
                Search users by username, name, email, WhatsApp, organization, or IP
              </label>
              <input
                id="admin-user-search"
                type="search"
                placeholder="Search @username, name, email, org..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
              />
            </div>
          </div>

          {/* ====================================================================
              OFFICIAL PAID PLANS & PAY-AS-YOU-GO BOOK CONVERSION REFERENCE (PAKISTAN + INTERNATIONAL)
             ==================================================================== */}
          <section
            aria-label="Official SBraille Paid Plans and Book Conversion Reference"
            className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Official SBraille Plans &amp; Rate Sheet (sbraille.github.io)
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Pakistani PKR Annual Pro Plans (50% off extra seats &amp; 50% off renewals), Pay-As-You-Go Book Conversion rates, and International WhatsApp quotes.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(buildShareablePricingSummaryText());
                    announcePolite('Copied formatted SBraille Pro Plans and Book Conversion pricing summary to clipboard for WhatsApp.');
                  } catch {
                    announceAssertive('Could not access clipboard automatically.');
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition cursor-pointer shrink-0"
              >
                Copy Official Pricing for WhatsApp
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 text-xs">
              {/* Annual Pro Plans (Pakistan PKR) */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {ANNUAL_PRO_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5"
                  >
                    <div className="font-extrabold text-white">{plan.name}</div>
                    <div className="text-base font-extrabold text-amber-300 tabular-nums">
                      {plan.annualPriceDisplay} <span className="text-[11px] text-slate-400 font-semibold">/ yr</span>
                    </div>
                    <div className="text-[11px] text-emerald-300 tabular-nums">
                      Extra seat: {plan.extraSeatPriceDisplay} (50% off)
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      Renewal: {plan.renewalPriceDisplay}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pay-As-You-Go & International */}
              <div className="lg:col-span-5 p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                <div className="font-extrabold text-emerald-300">
                  Pay-As-You-Go Book Conversion (Nursery–Matric)
                </div>
                <div className="space-y-1 text-[11px] text-slate-300 tabular-nums">
                  {PAY_AS_YOU_GO_RATES.map((rate) => (
                    <div key={rate.id} className="flex items-center justify-between gap-2">
                      <span>{rate.serviceName}</span>
                      <strong className="text-white shrink-0">
                        {rate.rateDisplay} {rate.unitLabel}
                      </strong>
                    </div>
                  ))}
                </div>
                <div className="pt-1.5 border-t border-slate-800 text-[11px] text-sky-300">
                  Advance payment · Client proofreads Word · Ready &lt; 3 days (no physical embossing) · College/University &amp; International quotes via WhatsApp (+92 300 5155202).
                </div>
              </div>
            </div>
          </section>

          {/* ====================================================================
              SINGLE COMPLETE UNIFIED FORM: USER ACCOUNT + PRO UPGRADE + ORGANIZATION LICENSE
             ==================================================================== */}
          <div className="bg-slate-950 border-2 border-emerald-500/60 rounded-2xl p-5 space-y-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
                  {editingUserId
                    ? `Editing Existing Account (@${unifiedUsername || 'user'})`
                    : 'Creating New User / Organization Account'}
                </span>
                <h3
                  ref={unifiedFormHeadingRef}
                  tabIndex={-1}
                  className="text-lg font-extrabold text-white mt-1 focus:outline-none"
                >
                  {editingUserId
                    ? `Unified Account, Pro Upgrade & License Editor: ${unifiedFullName} (@${unifiedUsername})`
                    : 'Single Complete Form — Add User, Configure Pro Upgrade & Issue Organization License'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {editingUserId && (
                  <button
                    type="button"
                    onClick={resetUnifiedFormToNewUser}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow transition cursor-pointer"
                  >
                    + Switch to Create New Account Mode
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmitUnifiedAccountForm} className="space-y-5">
              {/* BLOCK 1: Identity, Username Availability Check & Password Credentials */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Step 1: Identity, Username Check &amp; Sign-In Password Credentials
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="uni-fullname" className="block text-xs font-bold text-slate-200 mb-1">
                      Full Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="uni-fullname"
                      type="text"
                      required
                      value={unifiedFullName}
                      onChange={(e) => setUnifiedFullName(e.target.value)}
                      placeholder="e.g. Shahid Sohail Zafar"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-username" className="block text-xs font-bold text-slate-200 mb-1">
                      Username (For Welcome Login) <span className="text-rose-400">*</span>
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="uni-username"
                        type="text"
                        required
                        value={unifiedUsername}
                        onChange={(e) => {
                          setUnifiedUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''));
                          setUnifiedUsernameAvailable(null);
                        }}
                        placeholder="e.g. sbraille or ali_pk"
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-emerald-600/70 text-emerald-200 font-mono font-bold text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCheckUnifiedUsername(unifiedUsername)}
                        className="px-2.5 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white font-bold text-[11px] shrink-0"
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const base = (unifiedFullName || unifiedEmail.split('@')[0] || 'sbraille_user')
                            .toLowerCase()
                            .replace(/[^a-z0-9]/g, '');
                          const candidate = `${base.slice(0, 12)}_${Math.floor(100 + Math.random() * 899)}`;
                          setUnifiedUsername(candidate);
                          void handleCheckUnifiedUsername(candidate);
                        }}
                        className="px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] shrink-0"
                        title="Auto-suggest an available username"
                      >
                        Suggest
                      </button>
                    </div>
                    {unifiedUsernameCheckMsg && (
                      <span
                        className={`block text-[11px] mt-1 font-semibold ${
                          unifiedUsernameAvailable ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {unifiedUsernameCheckMsg}
                      </span>
                    )}
                  </div>

                  <div>
                    <label htmlFor="uni-password" className="block text-xs font-bold text-slate-200 mb-1">
                      {editingUserId ? 'Set / Reset Password (Optional)' : 'Initial Password (Required) *'}
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="uni-password"
                        type={showUnifiedPassword ? 'text' : 'password'}
                        required={!editingUserId}
                        value={unifiedPassword}
                        onChange={(e) => {
                          setUnifiedPassword(e.target.value);
                          setUnifiedConfirmPassword(e.target.value);
                        }}
                        placeholder={editingUserId ? 'Leave blank to keep current' : 'Min 6 characters'}
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowUnifiedPassword((v) => !v)}
                        className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold"
                      >
                        {showUnifiedPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="uni-confirm-password" className="block text-xs font-bold text-slate-200 mb-1">
                      Retype Password
                    </label>
                    <input
                      id="uni-confirm-password"
                      type={showUnifiedPassword ? 'text' : 'password'}
                      required={!editingUserId && Boolean(unifiedPassword)}
                      value={unifiedConfirmPassword}
                      onChange={(e) => setUnifiedConfirmPassword(e.target.value)}
                      placeholder={editingUserId ? 'Retype if resetting password' : 'Retype password'}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>
                </div>

                {/* Contact Row: E-Mail, Email Verified, Country Code + WhatsApp */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label htmlFor="uni-email" className="block text-xs font-bold text-slate-200 mb-1">
                      E-Mail ID <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="uni-email"
                      type="email"
                      required
                      value={unifiedEmail}
                      onChange={(e) => setUnifiedEmail(e.target.value)}
                      placeholder="user@example.com"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-wa" className="block text-xs font-bold text-slate-200 mb-1">
                      Country Code + WhatsApp Number
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        aria-label="Country code"
                        value={unifiedCountryCode}
                        onChange={(e) => setUnifiedCountryCode(e.target.value)}
                        className="w-16 px-2 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                      />
                      <input
                        id="uni-wa"
                        type="text"
                        value={unifiedWhatsapp}
                        onChange={(e) => setUnifiedWhatsapp(e.target.value)}
                        placeholder="3005155202"
                        className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="uni-account-type" className="block text-xs font-bold text-slate-200 mb-1">
                      Account Role / Category
                    </label>
                    <select
                      id="uni-account-type"
                      value={unifiedAccountType}
                      onChange={(e) => setUnifiedAccountType(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    >
                      <option value="Individual / Personal">Individual / Personal</option>
                      <option value="Student / Educator">Student / Educator</option>
                      <option value="School / Institute">School / Institute</option>
                      <option value="University / College">University / College</option>
                      <option value="Bank / Enterprise">Bank / Enterprise</option>
                      <option value="Braille Printing Press">Braille Printing Press</option>
                      <option value="Creator & Administrator">Creator &amp; Administrator</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <label className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-emerald-600/50 text-xs font-bold text-emerald-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={unifiedEmailVerified}
                        onChange={(e) => setUnifiedEmailVerified(e.target.checked)}
                      />
                      <span>E-Mail Verified &amp; Confirmed</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* BLOCK 2: Organization Details, City/Country, Message for Shahid & Admin Notes */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Step 2: Organization / Institute, Location, User Message for Shahid &amp; Admin Notes
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="uni-org-name" className="block text-xs font-bold text-slate-200 mb-1">
                      Organization / School / Press Name
                    </label>
                    <input
                      id="uni-org-name"
                      type="text"
                      value={unifiedOrgName}
                      onChange={(e) => setUnifiedOrgName(e.target.value)}
                      placeholder="e.g. National Special Education Centre"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-city-country" className="block text-xs font-bold text-slate-200 mb-1">
                      City &amp; Country
                    </label>
                    <input
                      id="uni-city-country"
                      type="text"
                      value={unifiedCityCountry}
                      onChange={(e) => setUnifiedCityCountry(e.target.value)}
                      placeholder="e.g. Lahore, Pakistan"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-msg-shahid" className="block text-xs font-bold text-slate-200 mb-1">
                      User&apos;s Message for Shahid
                    </label>
                    <input
                      id="uni-msg-shahid"
                      type="text"
                      value={unifiedMessageForShahid}
                      onChange={(e) => setUnifiedMessageForShahid(e.target.value)}
                      placeholder="Message submitted by user..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-admin-notes" className="block text-xs font-bold text-slate-200 mb-1">
                      Admin Note (Included in Official Email)
                    </label>
                    <input
                      id="uni-admin-notes"
                      type="text"
                      value={unifiedAdminNotes}
                      onChange={(e) => setUnifiedAdminNotes(e.target.value)}
                      placeholder="Welcome note or license remark..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* BLOCK 3: Unified License Profile, Pro Upgrade Status, Duration & Organization License Options */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-emerald-500/40 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                    Step 3: Plan Profile, Pro Upgrade Approval, Duration &amp; Organization License Options
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold text-sky-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unifiedResetQuotas}
                      onChange={(e) => setUnifiedResetQuotas(e.target.checked)}
                    />
                    <span>Reset Today&apos;s Export &amp; Emboss Quotas to 0</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label htmlFor="uni-status" className="block text-xs font-bold text-slate-200 mb-1">
                      Account Status
                    </label>
                    <select
                      id="uni-status"
                      value={unifiedStatus}
                      onChange={(e) =>
                        setUnifiedStatus(
                          e.target.value as 'active' | 'pending-approval' | 'banned' | 'expired'
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                    >
                      <option value="active">Active (Authorized)</option>
                      <option value="pending-approval">Pending Approval</option>
                      <option value="banned">Temporarily Suspended / Banned</option>
                      <option value="expired">Expired (Auto-shifts to Personal)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="uni-profile" className="block text-xs font-bold text-slate-200 mb-1">
                      License Profile Preset
                    </label>
                    <select
                      id="uni-profile"
                      value={unifiedProfileId}
                      onChange={(e) =>
                        handleSelectProfilePresetInUnifiedForm(e.target.value as UserProfilePresetId)
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-emerald-500/60 text-white font-bold text-xs"
                    >
                      <option value="full-access">Full Pro &amp; Org License (Unlimited)</option>
                      <option value="personal-free">Expanded Personal Use (Upgraded)</option>
                      <option value="personal-trial">Personal Use Only (Free Lifetime)</option>
                      <option value="custom">Custom Administrator Profile</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="uni-pro-status" className="block text-xs font-bold text-amber-300 mb-1">
                      Pro Upgrade Application Status
                    </label>
                    <select
                      id="uni-pro-status"
                      value={unifiedProUpgradeStatus}
                      onChange={(e) => {
                        const val = e.target.value as 'none' | 'pending' | 'approved';
                        setUnifiedProUpgradeStatus(val);
                        if (val === 'approved' && unifiedProfileId === 'personal-trial') {
                          handleSelectProfilePresetInUnifiedForm('full-access');
                        }
                      }}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-amber-500/60 text-amber-200 font-bold text-xs"
                    >
                      <option value="approved">Pro Upgrade Approved</option>
                      <option value="pending">Pending Pro Upgrade Request</option>
                      <option value="none">No Pro Upgrade Request (Personal)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="uni-duration" className="block text-xs font-bold text-slate-200 mb-1">
                      Feature / Pro Duration (Auto-Reverts to Personal on Expiry)
                    </label>
                    <div className="flex gap-1.5">
                      {unifiedDurationUnit !== 'unlimited' && (
                        <input
                          id="uni-duration"
                          type="number"
                          min={1}
                          max={5000}
                          value={unifiedDurationValue}
                          onChange={(e) => setUnifiedDurationValue(Math.max(1, Number(e.target.value) || 1))}
                          className="w-16 px-2 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                        />
                      )}
                      <select
                        aria-label="Duration unit"
                        value={unifiedDurationUnit}
                        onChange={(e) => setUnifiedDurationUnit(e.target.value as AccessDurationUnit)}
                        className="flex-1 min-w-0 px-2 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                      >
                        <option value="minutes">Minutes (Timed Unlock)</option>
                        <option value="hours">Hours (Timed Unlock)</option>
                        <option value="days">Days (Timed Unlock)</option>
                        <option value="weeks">Weeks (Timed Unlock)</option>
                        <option value="months">Months (Timed Unlock)</option>
                        <option value="years">Years (Timed Unlock)</option>
                        <option value="unlimited">Unlimited (Lifetime)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="uni-access-code" className="block text-xs font-bold text-emerald-300 mb-1">
                      License / Reference Code
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="uni-access-code"
                        type="text"
                        value={unifiedAccessCode}
                        onChange={(e) => setUnifiedAccessCode(e.target.value)}
                        placeholder="Auto or custom code"
                        className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-slate-950 border border-emerald-600/70 text-emerald-200 font-mono font-bold text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const easy = generateEasyRememberCodeClient(
                            unifiedOrgName || unifiedUsername || unifiedFullName || 'SBRAILLE'
                          );
                          setUnifiedAccessCode(easy);
                          announcePolite(`Generated reference license code: ${easy}`);
                        }}
                        className="px-2.5 py-2 rounded-lg bg-sky-800 hover:bg-sky-700 text-white font-bold text-[11px] shrink-0"
                      >
                        Easy
                      </button>
                    </div>
                  </div>
                </div>

                {/* One-Click Paid Pro Plan & Book Conversion Presets */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/35 space-y-2.5 text-xs">
                  <div className="font-extrabold text-emerald-300">
                    One-Click Official Plan Presets (Sets Pro Features, 1-Year / Trial Duration &amp; License Tier):
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ANNUAL_PRO_PLANS.map((plan) => {
                      const isActivePlan = unifiedOrgPlan === plan.defaultAdminLicensePlan && unifiedProfileId === 'full-access';
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => {
                            const proTpl = DEFAULT_USER_PROFILE_TEMPLATES['full-access'];
                            const nextYearDate = new Date();
                            nextYearDate.setFullYear(nextYearDate.getFullYear() + 1);
                            setUnifiedStatus('active');
                            setUnifiedProfileId('full-access');
                            setUnifiedProUpgradeStatus('approved');
                            setUnifiedDurationValue(1);
                            setUnifiedDurationUnit('years');
                            setUnifiedAccountType(plan.defaultAdminAccountType);
                            setUnifiedIncludeOrgLicense(true);
                            setUnifiedOrgPlan(plan.defaultAdminLicensePlan);
                            setUnifiedOrgMaxSeats(plan.defaultSeats);
                            setUnifiedOrgExpiresAt(nextYearDate.toISOString().slice(0, 10));
                            setUnifiedFeatures({ ...proTpl.features });
                            setUnifiedLimits({ ...proTpl.limits });
                            announcePolite(
                              `Applied ${plan.name} (${plan.annualPriceDisplay}/year, ${plan.defaultSeats} seat${plan.defaultSeats > 1 ? 's' : ''}) with Full Pro features.`
                            );
                          }}
                          className={`px-3 py-1.5 rounded-lg font-bold border transition cursor-pointer tabular-nums ${
                            isActivePlan
                              ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                              : 'bg-slate-900 hover:bg-slate-800 text-emerald-200 border-emerald-600/50'
                          }`}
                        >
                          {plan.name} ({plan.annualPriceDisplay}/yr)
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setUnifiedOrgPlan('Pay-As-You-Go Book Conversion');
                        setUnifiedOrgMaxSeats(1);
                        announcePolite('Tagged account with Pay-As-You-Go Book Conversion tier.');
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold border transition cursor-pointer ${
                        unifiedOrgPlan === 'Pay-As-You-Go Book Conversion'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-slate-700'
                      }`}
                    >
                      Pay-As-You-Go Client
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const proTpl = DEFAULT_USER_PROFILE_TEMPLATES['full-access'];
                        const nextYearDate = new Date();
                        nextYearDate.setFullYear(nextYearDate.getFullYear() + 1);
                        setUnifiedStatus('active');
                        setUnifiedProfileId('full-access');
                        setUnifiedProUpgradeStatus('approved');
                        setUnifiedDurationValue(1);
                        setUnifiedDurationUnit('years');
                        setUnifiedIncludeOrgLicense(true);
                        setUnifiedOrgPlan('International Custom Quote');
                        setUnifiedOrgExpiresAt(nextYearDate.toISOString().slice(0, 10));
                        setUnifiedFeatures({ ...proTpl.features });
                        setUnifiedLimits({ ...proTpl.limits });
                        announcePolite('Applied International Custom Quote (1-Year Full Pro).');
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold border transition cursor-pointer ${
                        unifiedOrgPlan === 'International Custom Quote'
                          ? 'bg-sky-400 text-slate-950 border-sky-300'
                          : 'bg-slate-900 hover:bg-slate-800 text-sky-200 border-sky-600/50'
                      }`}
                    >
                      International Custom Quote
                    </button>
                  </div>
                </div>

                {/* Quick Duration Presets Bar */}
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-amber-300">
                    Quick Duration Presets (After selected time &amp; duration, user automatically reverts to Personal Use Only facility):
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { label: '1 Hour', val: 1, unit: 'hours' as AccessDurationUnit },
                        { label: '24 Hours', val: 24, unit: 'hours' as AccessDurationUnit },
                        { label: '3 Days', val: 3, unit: 'days' as AccessDurationUnit },
                        { label: '7 Days', val: 7, unit: 'days' as AccessDurationUnit },
                        { label: '30 Days', val: 30, unit: 'days' as AccessDurationUnit },
                        { label: '1 Year', val: 1, unit: 'years' as AccessDurationUnit },
                        { label: 'Unlimited Lifetime', val: 1, unit: 'unlimited' as AccessDurationUnit },
                      ] as const
                    ).map((preset) => {
                      const activePreset =
                        unifiedDurationUnit === preset.unit &&
                        (preset.unit === 'unlimited' || unifiedDurationValue === preset.val);
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setUnifiedDurationValue(preset.val);
                            setUnifiedDurationUnit(preset.unit);
                            announcePolite(`Selected duration: ${preset.label}.`);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg font-bold transition cursor-pointer border ${
                            activePreset
                              ? 'bg-amber-500 text-slate-950 border-amber-300'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Unified Paid Plan / Organization License Sub-Block inside the same form */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-indigo-500/40 space-y-3">
                  <label className="flex items-center gap-2.5 text-xs font-extrabold text-indigo-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unifiedIncludeOrgLicense}
                      onChange={(e) => setUnifiedIncludeOrgLicense(e.target.checked)}
                    />
                    <span>
                      Also Issue / Update Paid Plan or Institutional License Record (Personal Pro, NGO Plan, Commercial Market, Pay-As-You-Go &amp; International)
                    </span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <label htmlFor="uni-org-plan" className="block text-xs font-bold text-slate-200 mb-1">
                        Paid Plan / Institutional License Tier
                      </label>
                      <select
                        id="uni-org-plan"
                        value={unifiedOrgPlan}
                        onChange={(e) => setUnifiedOrgPlan(e.target.value as InstitutionalLicensePlan)}
                        className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                      >
                        {ALL_OFFICIAL_LICENSE_PLANS.map((planOption) => (
                          <option key={planOption} value={planOption}>
                            {planOption}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="uni-org-seats" className="block text-xs font-bold text-slate-200 mb-1">
                        Authorized Seats (Extra Seats 50% Off)
                      </label>
                      <input
                        id="uni-org-seats"
                        type="number"
                        min={1}
                        max={10000}
                        value={unifiedOrgMaxSeats}
                        onChange={(e) => setUnifiedOrgMaxSeats(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs tabular-nums"
                      />
                    </div>

                    <div>
                      <label htmlFor="uni-org-exp" className="block text-xs font-bold text-slate-200 mb-1">
                        License / Renewal Date
                      </label>
                      <input
                        id="uni-org-exp"
                        type="date"
                        value={unifiedOrgExpiresAt}
                        onChange={(e) => setUnifiedOrgExpiresAt(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs"
                      />
                    </div>
                  </div>

                  {(() => {
                    const matchedAnnual = ANNUAL_PRO_PLANS.find(
                      (p) => p.defaultAdminLicensePlan === unifiedOrgPlan
                    );
                    if (!matchedAnnual) return null;
                    const est = calculateAnnualPlanPricing(matchedAnnual.id, unifiedOrgMaxSeats);
                    return (
                      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 tabular-nums">
                        <span>
                          <strong className="text-white">{matchedAnnual.name}</strong> · {est.totalSeats}{' '}
                          {est.totalSeats === 1 ? 'seat' : `seats (1 main + ${est.extraSeats} extra at 50% off)`}
                        </span>
                        <span>
                          Year 1 Total:{' '}
                          <strong className="text-amber-300">{formatPkr(est.firstYearTotalPkr)}</strong> · Renewal (50% off):{' '}
                          <strong className="text-emerald-300">{formatPkr(est.renewalTotalPkr)} / yr</strong>
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* BLOCK 4: Interactive Feature Toggle Buttons & All-Pro Duration Master Switch */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      Step 4: Enlisted Feature Toggle Buttons &amp; Pro Duration Controls
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Turn individual feature toggles <strong>ON</strong> or <strong>OFF</strong> for this user and selected duration, or toggle <strong>All Pro Features ON</strong> with one click. After the selected time and duration expires, the user automatically returns to the <strong>Personal Use Only</strong> facility.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(() => {
                      const allProEnabled = Boolean(
                        unifiedFeatures.allowBrailleTranslation &&
                          unifiedFeatures.allowEmbossingDisplayMode !== false &&
                          unifiedFeatures.allowCustomTables &&
                          unifiedFeatures.allowFileImport &&
                          unifiedFeatures.allowSaveExport &&
                          unifiedFeatures.allowHardwareEmbossing &&
                          unifiedFeatures.allowProofreadPdf &&
                          unifiedFeatures.allowPefExport &&
                          unifiedFeatures.allowMultiPageBatchExport &&
                          unifiedFeatures.allowUnlimitedDisplayCells &&
                          unifiedFeatures.allowBatchBookConversion
                      );
                      return (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={allProEnabled}
                          onClick={() => {
                            if (allProEnabled) {
                              const personalTpl = DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];
                              setUnifiedProfileId('personal-trial');
                              setUnifiedProUpgradeStatus('none');
                              setUnifiedFeatures({ ...personalTpl.features });
                              setUnifiedLimits({ ...personalTpl.limits });
                              announcePolite('Switched all Pro features OFF and restored Personal Use Only facility.');
                            } else {
                              const proTpl = DEFAULT_USER_PROFILE_TEMPLATES['full-access'];
                              setUnifiedProfileId('full-access');
                              setUnifiedProUpgradeStatus('approved');
                              setUnifiedFeatures({ ...proTpl.features });
                              setUnifiedLimits({ ...proTpl.limits });
                              if (unifiedDurationUnit === 'unlimited') {
                                setUnifiedDurationValue(30);
                                setUnifiedDurationUnit('days');
                              }
                              announcePolite(
                                `Switched All Pro Features ON for selected duration (${unifiedDurationValue} ${unifiedDurationUnit}).`
                              );
                            }
                          }}
                          className={`px-3.5 py-2 rounded-xl font-extrabold text-xs flex items-center gap-2 border transition cursor-pointer ${
                            allProEnabled
                              ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                              : 'bg-slate-950 hover:bg-slate-800 text-amber-200 border-amber-500/60'
                          }`}
                        >
                          <span
                            className={`w-8 h-4 rounded-full p-0.5 flex items-center ${
                              allProEnabled ? 'bg-slate-950 justify-end' : 'bg-slate-700 justify-start'
                            }`}
                          >
                            <span
                              className={`w-3 h-3 rounded-full ${
                                allProEnabled ? 'bg-emerald-400' : 'bg-slate-300'
                              }`}
                            />
                          </span>
                          <span>All Pro Features for Duration: {allProEnabled ? 'ON' : 'OFF'}</span>
                        </button>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={() => {
                        const personalTpl = DEFAULT_USER_PROFILE_TEMPLATES['personal-trial'];
                        setUnifiedProfileId('personal-trial');
                        setUnifiedProUpgradeStatus('none');
                        setUnifiedDurationUnit('unlimited');
                        setUnifiedDurationValue(1);
                        setUnifiedFeatures({ ...personalTpl.features });
                        setUnifiedLimits({ ...personalTpl.limits });
                        announcePolite('Reset form to standard Personal Use Only lifetime facility.');
                      }}
                      className="px-3 py-2 rounded-xl bg-sky-900/70 hover:bg-sky-800 border border-sky-500/50 text-sky-100 font-bold text-xs cursor-pointer"
                    >
                      Set to Personal Use Only Facility
                    </button>
                  </div>
                </div>

                {/* Enlisted Interactive Feature Toggle Buttons Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {(
                    [
                      {
                        key: 'allowBrailleTranslation' as const,
                        title: '330+ Languages & 372 Braille Tables',
                        subtitle: 'Live Grade-1 / Grade-2 Urdu, Arabic, UEB & Math translation',
                      },
                      {
                        key: 'allowEmbossingDisplayMode' as const,
                        title: 'All Display Options & Page Preview',
                        subtitle: 'Embossing Page View, Braille Display, 6-Dot, ASCII & Print',
                      },
                      {
                        key: 'allowFileImport' as const,
                        title: 'Open & Import Document Files',
                        subtitle: 'Import DOCX, PDF, BRF, BRL, TXT & Markdown books',
                      },
                      {
                        key: 'allowSaveExport' as const,
                        title: 'Save & Export Documents',
                        subtitle: 'Export BRF, BRL, Word DOCX, Printable PDF, HTML & TXT',
                      },
                      {
                        key: 'allowHardwareEmbossing' as const,
                        title: 'Direct Hardware Embossing (260 Models)',
                        subtitle: 'WebUSB, WebSerial, Raw TCP 9100 & System Spooler',
                      },
                      {
                        key: 'allowMultiPageBatchExport' as const,
                        title: 'Multi-Page Book Export & Emboss in 1 Attempt',
                        subtitle: 'ON: Full book in 1 attempt · OFF: 1 page of user choice/attempt',
                      },
                      {
                        key: 'allowCustomTables' as const,
                        title: 'Custom Braille Table Editor (Pro)',
                        subtitle: 'Create & edit custom dot rules and contraction tables',
                      },
                      {
                        key: 'allowProofreadPdf' as const,
                        title: 'Sighted Editor Proofread PDF (Pro)',
                        subtitle: 'Interline print + 6-dot tactile socket overlay PDF',
                      },
                      {
                        key: 'allowPefExport' as const,
                        title: 'Production PEF (.PEF XML) Export (Pro)',
                        subtitle: 'ISO/IEC 17351 Portable Embosser Format for Braille presses',
                      },
                      {
                        key: 'allowUnlimitedDisplayCells' as const,
                        title: '40–160 Cell Wide Braille Displays (Pro)',
                        subtitle: 'ON: Up to 160 cells · OFF: Personal Use up to 32 cells',
                      },
                      {
                        key: 'allowBatchBookConversion' as const,
                        title: 'Large Volume Book & Batch Processing (Pro)',
                        subtitle: 'High-volume book formatting and multi-volume splitting',
                      },
                      {
                        key: 'allowCloudAudioAndTour' as const,
                        title: 'Bilingual Audio Briefings & Guided Tour',
                        subtitle: 'Urdu & English voice assistant and guided audio tour',
                      },
                    ] as const
                  ).map((item) => {
                    const isChecked = Boolean(unifiedFeatures[item.key]);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="switch"
                        aria-checked={isChecked}
                        onClick={() => {
                          const nextVal = !isChecked;
                          setUnifiedFeatures((prev) => ({
                            ...prev,
                            [item.key]: nextVal,
                          }));
                          if (item.key === 'allowMultiPageBatchExport') {
                            setUnifiedLimits((prev) => ({
                              ...prev,
                              maxPagesPerDocument: nextVal ? Math.max(500, prev.maxPagesPerDocument || 500) : 1,
                              maxExportLinesPerPage: nextVal ? Math.max(40, prev.maxExportLinesPerPage || 40) : 28,
                              maxExportCharsPerLine: nextVal ? Math.max(50, prev.maxExportCharsPerLine || 50) : 40,
                            }));
                          }
                          if (item.key === 'allowUnlimitedDisplayCells') {
                            setUnifiedLimits((prev) => ({
                              ...prev,
                              maxBrailleDisplayCells: nextVal ? 160 : 32,
                            }));
                          }
                          if (nextVal && unifiedProfileId === 'personal-trial') {
                            setUnifiedProfileId('custom');
                            if (unifiedDurationUnit === 'unlimited') {
                              setUnifiedDurationValue(7);
                              setUnifiedDurationUnit('days');
                            }
                          }
                          announcePolite(`${item.title}: turned ${nextVal ? 'ON' : 'OFF'}.`);
                        }}
                        className={`p-3 rounded-xl border text-left transition flex items-start justify-between gap-2.5 cursor-pointer ${
                          isChecked
                            ? 'bg-emerald-950/35 border-emerald-500/60 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-white">{item.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.subtitle}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md font-extrabold text-[11px] shrink-0 border ${
                            isChecked
                              ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {isChecked ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Numeric Limits Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-1">
                  <div>
                    <label htmlFor="uni-lim-cells" className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Max Display Cells
                    </label>
                    <input
                      id="uni-lim-cells"
                      type="number"
                      min={12}
                      max={160}
                      value={unifiedLimits.maxBrailleDisplayCells ?? 32}
                      onChange={(e) =>
                        setUnifiedLimits((prev) => ({
                          ...prev,
                          maxBrailleDisplayCells: Number(e.target.value) || 32,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-lim-pages" className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Max Pages / Doc
                    </label>
                    <input
                      id="uni-lim-pages"
                      type="number"
                      min={1}
                      max={50000}
                      value={unifiedLimits.maxPagesPerDocument}
                      onChange={(e) =>
                        setUnifiedLimits((prev) => ({
                          ...prev,
                          maxPagesPerDocument: Number(e.target.value) || 1,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-lim-lines" className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Max Lines / Page
                    </label>
                    <input
                      id="uni-lim-lines"
                      type="number"
                      min={1}
                      max={1000}
                      value={unifiedLimits.maxExportLinesPerPage ?? 28}
                      onChange={(e) =>
                        setUnifiedLimits((prev) => ({
                          ...prev,
                          maxExportLinesPerPage: Number(e.target.value) || 28,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-lim-chars" className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Max Chars / Line
                    </label>
                    <input
                      id="uni-lim-chars"
                      type="number"
                      min={10}
                      max={1000}
                      value={unifiedLimits.maxExportCharsPerLine ?? 40}
                      onChange={(e) =>
                        setUnifiedLimits((prev) => ({
                          ...prev,
                          maxExportCharsPerLine: Number(e.target.value) || 40,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-lim-exp" className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Exports / Day
                    </label>
                    <input
                      id="uni-lim-exp"
                      type="number"
                      min={1}
                      max={5000}
                      value={unifiedLimits.maxExportsPerDay}
                      onChange={(e) =>
                        setUnifiedLimits((prev) => ({
                          ...prev,
                          maxExportsPerDay: Number(e.target.value) || 1,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-lim-emb" className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Emboss Pages / Day
                    </label>
                    <input
                      id="uni-lim-emb"
                      type="number"
                      min={1}
                      max={5000}
                      value={unifiedLimits.maxEmbossPagesPerDay ?? 1}
                      onChange={(e) =>
                        setUnifiedLimits((prev) => ({
                          ...prev,
                          maxEmbossPagesPerDay: Number(e.target.value) || 1,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="uni-lim-mb" className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Max File Size (MB)
                    </label>
                    <input
                      id="uni-lim-mb"
                      type="number"
                      min={1}
                      max={1000}
                      value={unifiedLimits.maxFileSizeMb}
                      onChange={(e) =>
                        setUnifiedLimits((prev) => ({
                          ...prev,
                          maxFileSizeMb: Number(e.target.value) || 25,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Unified Complete Form CTA */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={savingUnifiedAccount}
                  className="flex-1 min-w-[280px] py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm shadow-lg transition cursor-pointer"
                >
                  {savingUnifiedAccount
                    ? 'Saving Account, Pro Status & License + Dispatching Emails...'
                    : editingUserId
                    ? `Save All Changes for @${unifiedUsername || 'user'} + Email User & ${
                        config.alertRecipientEmail || 'rjssz@live.com'
                      }`
                    : `Create Account (@${unifiedUsername || 'new_user'}), Issue License & Email User + ${
                        config.alertRecipientEmail || 'rjssz@live.com'
                      }`}
                </button>
                {editingUserId && (
                  <button
                    type="button"
                    onClick={resetUnifiedFormToNewUser}
                    className="py-3.5 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs transition cursor-pointer"
                  >
                    Clear Form / New Account
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* ====================================================================
              PERMANENT CLOUD DIRECTORY (FIRESTORE) & BULK EMAIL IMPORT
             ==================================================================== */}
          <div className="bg-slate-950 border border-emerald-500/35 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-2xl">
                <h3 className="text-sm font-bold text-emerald-300">
                  Permanent Cloud User Directory (Firestore)
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {cloudAdminVerified && cloudAdminUser
                    ? `Connected as ${cloudAdminUser.email}. Every new sign-up, edit, and Pro upgrade is saved permanently in Firestore so server restarts can never lose your users.${
                        cloudCounts
                          ? ` (${cloudCounts.directory} directory · ${cloudCounts.grants} license grants${
                              cloudCounts.legacy > 0 ? ` · ${cloudCounts.legacy} previous profiles` : ''
                            })`
                          : ''
                      }`
                    : 'Connect your Admin Google account (akabbraillepress@gmail.com or rjssz@live.com) to load every user saved in Firestore permanently and keep all Pro upgrades across server restarts.'}
                </p>
                {cloudSyncStatus && (
                  <p className="text-xs text-emerald-200 font-semibold" role="status" aria-live="polite">
                    {cloudSyncStatus}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!cloudAdminVerified || !cloudAdminUser ? (
                  <>
                    <button
                      type="button"
                      disabled={cloudSyncBusy}
                      onClick={handleConnectAdminCloudAccount}
                      className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer disabled:opacity-60"
                    >
                      {cloudSyncBusy ? 'Connecting...' : 'Connect Admin Google Account'}
                    </button>
                    <button
                      type="button"
                      aria-expanded={cloudEmailOpen}
                      onClick={() => setCloudEmailOpen((prev) => !prev)}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs transition cursor-pointer"
                    >
                      {cloudEmailOpen ? 'Hide Email Connect' : 'Connect with Admin Email & Password'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={cloudSyncBusy}
                      onClick={() => void syncPermanentCloudDirectory(cloudAdminUser, false)}
                      className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer disabled:opacity-60"
                    >
                      {cloudSyncBusy ? 'Syncing...' : 'Sync Cloud Users Now'}
                    </button>
                    <button
                      type="button"
                      aria-expanded={cloudImportOpen}
                      onClick={() => setCloudImportOpen((prev) => !prev)}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs transition cursor-pointer"
                    >
                      {cloudImportOpen ? 'Hide Email Import' : 'Import Emails from Firebase Auth'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {(!cloudAdminVerified || !cloudAdminUser) && cloudEmailOpen && (
              <form
                onSubmit={handleConnectAdminCloudWithEmail}
                className="border-t border-slate-800 pt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end"
              >
                <label className="space-y-1 text-xs font-semibold text-slate-200">
                  <span>Admin Email Address</span>
                  <input
                    type="email"
                    required
                    value={cloudEmailInput}
                    onChange={(e) => setCloudEmailInput(e.target.value)}
                    placeholder="akabbraillepress@gmail.com"
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-200">
                  <span>Firebase Account Password</span>
                  <input
                    type="password"
                    required
                    value={cloudPasswordInput}
                    onChange={(e) => setCloudPasswordInput(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </label>
                <button
                  type="submit"
                  disabled={cloudSyncBusy}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-60"
                >
                  {cloudSyncBusy ? 'Connecting...' : 'Connect Cloud Directory'}
                </button>
              </form>
            )}

            {cloudAdminVerified && cloudAdminUser && cloudImportOpen && (
              <form
                onSubmit={handleBulkImportEmailsToCloud}
                className="border-t border-slate-800 pt-3 space-y-3"
              >
                <p className="text-xs text-slate-300 leading-relaxed">
                  Paste one or more email addresses copied from your{' '}
                  <a
                    href="https://console.firebase.google.com/project/gold-bliss-txq1s/authentication/users"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-300 underline font-semibold"
                  >
                    Firebase Authentication Users page
                  </a>{' '}
                  (separated by lines, spaces, or commas). Each email is stored permanently in Firestore and automatically inherits its assigned plan the moment the user signs in.
                </p>
                <label className="block space-y-1 text-xs font-semibold text-slate-200">
                  <span>Email Addresses</span>
                  <textarea
                    rows={3}
                    value={cloudImportEmails}
                    onChange={(e) => setCloudImportEmails(e.target.value)}
                    placeholder="user1@example.com, user2@example.com"
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="space-y-1 text-xs font-semibold text-slate-200">
                    <span>Plan to Assign</span>
                    <select
                      value={cloudImportProfile}
                      onChange={(e) => setCloudImportProfile(e.target.value as UserProfilePresetId)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                    >
                      <option value="full-access">Full Pro &amp; Org License</option>
                      <option value="personal-trial">Personal Edition (Free)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-200">
                    <span>Duration Amount</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      disabled={cloudImportDurationUnit === 'unlimited'}
                      value={cloudImportDurationVal}
                      onChange={(e) => setCloudImportDurationVal(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white disabled:opacity-50"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-200">
                    <span>Duration Unit</span>
                    <select
                      value={cloudImportDurationUnit}
                      onChange={(e) => setCloudImportDurationUnit(e.target.value as AccessDurationUnit)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                    >
                      <option value="days">Days</option>
                      <option value="months">Months</option>
                      <option value="years">Years</option>
                      <option value="unlimited">Unlimited</option>
                    </select>
                  </label>
                </div>
                <label className="block space-y-1 text-xs font-semibold text-slate-200">
                  <span>Admin Note (optional)</span>
                  <input
                    type="text"
                    value={cloudImportNotes}
                    onChange={(e) => setCloudImportNotes(e.target.value)}
                    placeholder="e.g., Upgraded from Firebase Auth signup list"
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500"
                  />
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={cloudImporting}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-60"
                  >
                    {cloudImporting ? 'Saving Permanently...' : 'Save & Apply Plan Permanently'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* ====================================================================
              REGISTERED USERS DIRECTORY & PRO UPGRADE APPLICATIONS
             ==================================================================== */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-xl p-3.5">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">
                  Registered SBraille Accounts &amp; Pro Upgrade Applications ({filteredUsers.length} shown of {usersList.length})
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {(
                    [
                      { id: 'all' as const, label: `All Accounts (${usersList.length})` },
                      {
                        id: 'pending-pro' as const,
                        label: `Pending Pro Upgrade Requests (${
                          usersList.filter((u) => u.proUpgradeStatus === 'pending' || u.status === 'pending-approval')
                            .length
                        })`,
                      },
                      {
                        id: 'pro-active' as const,
                        label: `Active Pro / Timed Grants (${
                          usersList.filter(
                            (u) =>
                              u.profileId === 'full-access' ||
                              u.profileId === 'personal-free' ||
                              u.profileId === 'custom'
                          ).length
                        })`,
                      },
                      {
                        id: 'personal' as const,
                        label: `Personal Edition (${usersList.filter((u) => u.profileId === 'personal-trial').length})`,
                      },
                      {
                        id: 'suspended' as const,
                        label: `Suspended / Banned (${
                          usersList.filter((u) => u.status === 'banned' || u.status === 'expired').length
                        })`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setUserFilterTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        userFilterTab === tab.id
                          ? 'bg-emerald-500 text-slate-950 shadow'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportUsersCsv}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  Export All Users CSV
                </button>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-sm text-slate-400">
                No users match your search filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredUsers.map((usr) => {
                  const isEditingThisUser = editingUserId === usr.id;
                  const waDigits = usr.fullWhatsapp.replace(/[^0-9]/g, '');
                  const hasPendingProRequest = usr.proUpgradeStatus === 'pending';
                  return (
                    <article
                      key={usr.id}
                      aria-label={`User ${usr.fullName} (@${usr.username || 'user'})`}
                      className={`bg-slate-950 border-2 rounded-xl p-5 space-y-4 ${
                        isEditingThisUser
                          ? 'border-emerald-500'
                          : hasPendingProRequest
                          ? 'border-amber-500/80'
                          : 'border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-lg font-bold text-white">{usr.fullName}</h4>
                            <span className="px-2.5 py-0.5 rounded bg-indigo-950 border border-indigo-500/60 text-indigo-200 font-mono font-extrabold text-xs">
                              @{usr.username || 'user'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-bold ${
                                usr.emailVerified !== false
                                  ? 'bg-emerald-950/80 border border-emerald-600/50 text-emerald-300'
                                  : 'bg-amber-950/80 border border-amber-600/50 text-amber-300'
                              }`}
                            >
                              {usr.emailVerified !== false ? 'Email Confirmed' : 'Awaiting Email Confirmation'}
                            </span>
                            {hasPendingProRequest && (
                              <span className="px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold text-xs uppercase">
                                Applied for Pro Upgrade
                              </span>
                            )}
                            {usr.oneDayTrialClaimed && (() => {
                              const expIso = usr.accessExpiresAt || usr.oneDayTrialExpiresAt;
                              const isTrialLive =
                                usr.profileId === 'full-access' &&
                                Boolean(expIso) &&
                                Number.isFinite(new Date(expIso!).getTime()) &&
                                new Date(expIso!).getTime() > Date.now();
                              return (
                                <span
                                  className={`px-2 py-0.5 rounded text-xs font-bold border ${
                                    isTrialLive
                                      ? 'bg-sky-950/80 border-sky-500/60 text-sky-200'
                                      : 'bg-slate-900 border-slate-700 text-slate-300'
                                  }`}
                                >
                                  {isTrialLive
                                    ? `1-Day Trial Active (until ${new Date(expIso!).toLocaleString()})`
                                    : '1-Day Trial Used'}
                                </span>
                              );
                            })()}
                            <span
                              className={`text-xs font-bold uppercase ${
                                usr.status === 'active'
                                  ? 'text-emerald-300'
                                  : usr.status === 'pending-approval'
                                  ? 'text-amber-300'
                                  : 'text-red-400'
                              }`}
                            >
                              Status: {usr.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 font-mono">
                            <span>E-Mail: {usr.email}</span>
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span>
                              WhatsApp:{' '}
                              <a
                                href={`https://wa.me/${waDigits}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-300 hover:underline"
                              >
                                {usr.fullWhatsapp}
                              </a>
                            </span>
                            {usr.accountType && (
                              <>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="text-amber-300">{usr.accountType}</span>
                              </>
                            )}
                            {usr.organizationName && (
                              <>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="text-sky-300">Org: {usr.organizationName}</span>
                              </>
                            )}
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span>
                              Plan:{' '}
                              {usr.profileId === 'personal-trial'
                                ? 'Personal Use Only (Free Lifetime)'
                                : usr.profileId === 'full-access'
                                ? 'Full Pro License (Unlimited)'
                                : usr.profileId}
                            </span>
                            {usr.organizationPlan && (
                              <>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="text-emerald-300 font-bold">
                                  Tier: {usr.organizationPlan}
                                  {usr.organizationMaxSeats && usr.organizationMaxSeats > 1
                                    ? ` (${usr.organizationMaxSeats} seats)`
                                    : ''}
                                </span>
                              </>
                            )}
                          </div>

                          {(usr.messageForShahid || usr.proUpgradeMessage) && (
                            <div className="p-2.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs text-amber-200">
                              <strong>Message for Shahid:</strong>{' '}
                              {usr.proUpgradeMessage || usr.messageForShahid}
                            </div>
                          )}
                        </div>

                        {/* User Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openUserEditor(usr)}
                            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold whitespace-nowrap shadow cursor-pointer"
                          >
                            Load in Unified Form (Edit / Password / Pro / Org License)
                          </button>

                          {!usr.isMasterAccount && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuickApproveUserPreset(usr, 'full-access', 24, 'hours')
                                }
                                className="px-2.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                              >
                                All Pro (24 Hours)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuickApproveUserPreset(usr, 'full-access', 7, 'days')
                                }
                                className="px-2.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                              >
                                All Pro (7 Days)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuickApproveUserPreset(usr, 'full-access', 1, 'months')
                                }
                                className="px-2.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                              >
                                All Pro (1 Month)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuickApproveUserPreset(usr, 'full-access', 1, 'years')
                                }
                                className="px-2.5 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                              >
                                All Pro (1 Year)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleQuickApproveUserPreset(usr, 'full-access', 1, 'unlimited')
                                }
                                className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold whitespace-nowrap cursor-pointer"
                              >
                                All Pro (Lifetime)
                              </button>
                              {(usr.profileId !== 'personal-trial' || usr.accessExpiresAt) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickApproveUserPreset(usr, 'personal-trial', 1, 'unlimited')
                                  }
                                  className="px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                                >
                                  Revert to Personal Use Only
                                </button>
                              )}
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => handleSendLicenseEmailToUserAndAdmin(usr)}
                            className="px-3 py-2 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            Email Details to User &amp; Me
                          </button>

                          <button
                            type="button"
                            onClick={() => handleResetUserDailyQuotas(usr)}
                            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            Reset Quotas
                          </button>

                          {!usr.isMasterAccount && (
                            <>
                              {usr.status === 'banned' ? (
                                <button
                                  type="button"
                                  onClick={() => handleBanOrUnbanUser(usr, true)}
                                  className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                                >
                                  Unban Now
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleBanOrUnbanUser(usr, false)}
                                  className="px-3 py-2 rounded-lg bg-amber-900/80 hover:bg-amber-800 text-amber-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
                                >
                                  Ban 24h
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveUserCompletely(usr)}
                                className="px-3 py-2 rounded-lg bg-red-950 hover:bg-red-900 border border-red-800 text-red-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
                              >
                                Remove User
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Telemetry Grid */}
                      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80 text-xs tabular-nums">
                        <div>
                          <dt className="text-slate-400">Time Last Active (PKT) &amp; Duration</dt>
                          <dd className="text-white font-semibold mt-0.5">
                            {formatPakistanStandardTime(usr.lastActiveAt)}
                          </dd>
                          <dd className="text-emerald-300 font-mono">
                            Active Time: {formatDurationSecondsHuman(usr.totalActiveSeconds)} ({usr.sessionCount} sessions)
                          </dd>
                        </div>

                        <div>
                          <dt className="text-slate-400">Access Duration &amp; Expiry (PKT)</dt>
                          <dd className="text-white font-semibold mt-0.5">
                            {usr.durationUnit === 'unlimited'
                              ? 'Unlimited Lifetime'
                              : `${usr.durationValue} ${usr.durationUnit} (Shifts to Personal on expiry)`}
                          </dd>
                          <dd className="text-slate-300 font-mono">
                            Expires: {usr.accessExpiresAt ? formatPakistanStandardTime(usr.accessExpiresAt) : 'Never (Lifetime)'}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-slate-400">Current Limits &amp; Daily Usage (PKT)</dt>
                          <dd className="text-white font-semibold mt-0.5">
                            Display: ≤{usr.limits.maxBrailleDisplayCells ?? 32} cells · Page: ≤{usr.limits.maxPagesPerDocument} pg ({usr.limits.maxExportLinesPerPage ?? 28}×{usr.limits.maxExportCharsPerLine ?? 40})
                          </dd>
                          <dd className="text-slate-300 font-mono">
                            Today Exports: {usr.exportsTodayCount ?? 0}/{usr.limits.maxExportsPerDay} · Emboss: {usr.embossPagesTodayCount ?? 0}/{usr.limits.maxEmbossPagesPerDay ?? 1}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-slate-400">Device &amp; IP Address Details</dt>
                          <dd className="text-amber-300 font-mono font-bold mt-0.5">
                            IP: {usr.deviceInfo.ipAddress}
                          </dd>
                          <dd className="text-slate-300 truncate" title={usr.deviceInfo.userAgent}>
                            {usr.deviceInfo.platformOs} · {usr.deviceInfo.browserName} · {usr.deviceInfo.screenResolution}
                          </dd>
                        </div>
                      </dl>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Organization / Institutional Licenses Table (Issued via Unified Form above) */}
          {config.licenses.length > 0 && (
            <div className="border-t border-slate-800 pt-5 space-y-3">
              <h3 className="text-base font-bold text-white">
                Active Organization &amp; Institutional Licenses ({config.licenses.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs tabular-nums" aria-label="Institutional License Keys">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase">
                      <th scope="col" className="py-2 px-3">License Code</th>
                      <th scope="col" className="py-2 px-3">Organization</th>
                      <th scope="col" className="py-2 px-3">Plan &amp; Seats</th>
                      <th scope="col" className="py-2 px-3">Expires</th>
                      <th scope="col" className="py-2 px-3">Status</th>
                      <th scope="col" className="py-2 px-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {config.licenses.map((lic) => {
                      const isEditingLic = editingLicenseId === lic.id;
                      return (
                        <tr key={lic.id}>
                          <th scope="row" className="py-2.5 px-3 font-mono font-bold text-emerald-300">
                            {isEditingLic ? (
                              <input
                                type="text"
                                aria-label={`Customise license code for ${lic.organization}`}
                                value={editLicCode}
                                onChange={(e) => setEditLicCode(e.target.value)}
                                className="w-36 px-2 py-1 rounded bg-slate-950 border border-emerald-500 text-emerald-200 font-mono text-xs"
                              />
                            ) : (
                              lic.code
                            )}
                          </th>
                          <td className="py-2.5 px-3 text-white">{lic.organization}</td>
                          <td className="py-2.5 px-3 text-slate-300">
                            {lic.plan} ({lic.maxSeats} seats)
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-300">
                            {isEditingLic ? (
                              <input
                                type="date"
                                aria-label={`Expiration date for ${lic.organization}`}
                                value={editLicExpires}
                                onChange={(e) => setEditLicExpires(e.target.value)}
                                className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white text-xs"
                              />
                            ) : (
                              lic.expiresAt
                            )}
                          </td>
                          <td className="py-2.5 px-3">{lic.active ? 'Active' : 'Suspended'}</td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap gap-1.5">
                              {isEditingLic ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveEditedLicenseCode(lic.id, lic.organization)}
                                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingLicenseId(null)}
                                    className="px-2 py-1 rounded bg-slate-800 text-slate-200"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingLicenseId(lic.id);
                                    setEditLicCode(lic.code);
                                    setEditLicExpires(lic.expiresAt || '2028-12-31');
                                  }}
                                  className="px-2.5 py-1 rounded bg-sky-900 hover:bg-sky-800 text-sky-200 font-semibold"
                                >
                                  Edit Code
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleLicenseActive(lic.id, !lic.active, lic.organization)}
                                className="px-2 py-1 rounded bg-slate-800 text-slate-200"
                              >
                                {lic.active ? 'Suspend' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLicense(lic.id, lic.organization)}
                                className="px-2 py-1 rounded bg-red-950 text-red-200"
                              >
                                Revoke
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* ====================================================================
            SECTION 3: USER FILES FROM PREVIOUS 24 HOURS — INSPECT & RETRIEVE (Alt+3)
           ==================================================================== */}
        <section
          aria-labelledby="admin-sec-3-files24h"
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5 scroll-mt-16"
        >
          <div className="border-b border-slate-800 pb-3">
            <h2
              id="admin-sec-3-files24h"
              tabIndex={-1}
              className="text-xl font-bold text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              3. User Files from Previous 24 Hours — Inspect &amp; Retrieve (Alt+3)
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              SBraille automatically keeps user documents opened, composed, or exported during the previous 24 hours so
              you can inspect or retrieve them as Print Text (.txt), ASCII Braille (.brf), or Unicode Braille (.brl).
            </p>
          </div>

          {files24hList.length === 0 ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 text-center text-sm text-slate-400">
              No user files have been recorded in the last 24 hours yet. As soon as any user opens, edits, or exports a
              document, it will appear here for 24 hours.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm tabular-nums" aria-label="User Files from Previous 24 Hours">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                    <th scope="col" className="py-2.5 px-3">File Name</th>
                    <th scope="col" className="py-2.5 px-3">User &amp; Contact</th>
                    <th scope="col" className="py-2.5 px-3">Table &amp; Pages</th>
                    <th scope="col" className="py-2.5 px-3">Saved At (PKT)</th>
                    <th scope="col" className="py-2.5 px-3">Retrieve / Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {files24hList.map((file) => (
                    <tr key={file.id} className="hover:bg-slate-950/60">
                      <th scope="row" className="py-3 px-3 font-bold text-white">
                        <div>{file.fileName}</div>
                        <div className="text-xs font-normal text-slate-400">
                          Action: {file.sourceAction} · {file.charCount} chars
                        </div>
                      </th>
                      <td className="py-3 px-3 text-xs text-slate-300">
                        <div className="font-semibold text-white">{file.userFullName}</div>
                        <div className="font-mono">{file.userEmail} · {file.userWhatsapp}</div>
                        <div className="font-mono text-amber-300">IP: {file.userIp}</div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-300 font-mono">
                        <div>Table: {file.tableId}</div>
                        <div>{file.pageCount} Braille pages</div>
                      </td>
                      <td className="py-3 px-3 text-xs font-mono text-slate-300">
                        <div>{formatPakistanStandardTime(file.createdAt)}</div>
                        <div className="text-slate-500">
                          Expires: {formatPakistanStandardTime(file.expiresAt)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedFile(inspectedFile?.id === file.id ? null : file);
                              announcePolite(`Inspecting file ${file.fileName} by ${file.userFullName}.`);
                            }}
                            className="px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold"
                          >
                            {inspectedFile?.id === file.id ? 'Hide Preview' : 'Inspect File'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadRetainedFile(file, 'txt')}
                            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold"
                          >
                            Retrieve .TXT
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadRetainedFile(file, 'brf')}
                            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold"
                          >
                            Retrieve .BRF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadRetainedFile(file, 'brl')}
                            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold"
                          >
                            Retrieve .BRL
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRetainedFile(file)}
                            className="px-2.5 py-1.5 rounded bg-red-950 hover:bg-red-900 text-red-200 text-xs font-semibold"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Accessible Inline Inspector for Selected 24h User File */}
          {inspectedFile && (
            <div
              role="region"
              aria-label={`File Inspector for ${inspectedFile.fileName}`}
              className="bg-slate-950 border border-emerald-500/60 rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-emerald-300">
                  Inspecting File: {inspectedFile.fileName} (User: {inspectedFile.userFullName})
                </h3>
                <button
                  type="button"
                  onClick={() => setInspectedFile(null)}
                  className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                >
                  Close File Inspector
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Source Print Text Content
                  </label>
                  <textarea
                    readOnly
                    rows={8}
                    value={inspectedFile.printText || '(Direct Braille entry — no separate print source)'}
                    className="w-full p-3 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Translated Braille Dots &amp; ASCII BRF Content
                  </label>
                  <textarea
                    readOnly
                    rows={8}
                    value={
                      inspectedFile.brailleAscii
                        ? `${asciiToUnicode(inspectedFile.brailleAscii)}\n\n--- ASCII BRF ---\n${inspectedFile.brailleAscii}`
                        : '(No Braille output recorded)'
                    }
                    className="w-full p-3 rounded-lg bg-slate-900 border border-slate-800 text-amber-200 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ====================================================================
            SECTION 4: PRE-DEFINED USER PROFILES & EMAIL ALERTS TO rjssz@live.com (Alt+4)
           ==================================================================== */}
        <section
          aria-labelledby="admin-sec-4-profiles"
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6 scroll-mt-16"
        >
          <div className="border-b border-slate-800 pb-3">
            <h2
              id="admin-sec-4-profiles"
              tabIndex={-1}
              className="text-xl font-bold text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              4. Pre-Defined User Profiles, Welcome Screen Gate &amp; Email Alerts to rjssz@live.com (Alt+4)
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Configure the Welcome registration screen, default limits for <strong>Personal Use Only (Free Lifetime Edition)</strong>,
              <strong> Approved Personal Use</strong>, and <strong>Full License (Unlimited)</strong>, and inspect all registration
              alerts sent to <code className="font-mono text-emerald-300">rjssz@live.com</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 bg-slate-950 border border-slate-800 rounded-xl p-4 items-center">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 rounded-lg p-3.5">
              <div>
                <span className="font-bold text-white block text-sm">
                  One-Click Subscription &amp; Welcome Screen Gate
                </span>
                <span className="text-xs text-slate-300 block mt-0.5">
                  {config.requireWelcomeScreenGate
                    ? 'Currently ON: Users see Welcome Screen & Account Status Bar.'
                    : 'Currently OFF: Welcome Screen skipped; clean layout without account.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleOneClickToggleSubscription(!config.requireWelcomeScreenGate)}
                disabled={togglingSubscription}
                aria-pressed={config.requireWelcomeScreenGate}
                className={`px-4 py-2.5 rounded-lg font-extrabold text-xs whitespace-nowrap shrink-0 ${
                  config.requireWelcomeScreenGate
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {togglingSubscription
                  ? 'Switching...'
                  : config.requireWelcomeScreenGate
                  ? 'Turn OFF Subscription (1-Click)'
                  : 'Turn ON Subscription (1-Click)'}
              </button>
            </div>

            <div>
              <label htmlFor="admin-alert-email" className="block text-xs font-semibold text-slate-200 mb-1">
                Owner Alert &amp; CC Recipient E-Mail (Receives All Registration &amp; License Emails)
              </label>
              <input
                id="admin-alert-email"
                type="email"
                value={config.alertRecipientEmail || 'rjssz@live.com'}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    alertRecipientEmail: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm font-mono"
              />
            </div>
          </div>

          {/* Pre-Defined Profile Templates Editor */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(['personal-trial', 'personal-free', 'full-access'] as const).map((presetKey) => {
              const tpl =
                config.profileTemplates?.[presetKey] || DEFAULT_USER_PROFILE_TEMPLATES[presetKey];
              return (
                <div
                  key={presetKey}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
                >
                  <h3 className="text-sm font-bold text-amber-300">{tpl.name}</h3>
                  <p className="text-xs text-slate-400">{tpl.description}</p>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-slate-300 mb-1">Display Cells / Line</label>
                      <input
                        type="number"
                        min={12}
                        max={80}
                        value={tpl.limits.maxBrailleDisplayCells ?? 32}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            profileTemplates: {
                              ...prev.profileTemplates,
                              [presetKey]: {
                                ...tpl,
                                limits: {
                                  ...tpl.limits,
                                  maxBrailleDisplayCells: Number(e.target.value) || 32,
                                },
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Max Pages / Doc</label>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={tpl.limits.maxPagesPerDocument}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            profileTemplates: {
                              ...prev.profileTemplates,
                              [presetKey]: {
                                ...tpl,
                                limits: {
                                  ...tpl.limits,
                                  maxPagesPerDocument: Number(e.target.value) || 1,
                                },
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Max Lines / Page</label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={tpl.limits.maxExportLinesPerPage ?? 28}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            profileTemplates: {
                              ...prev.profileTemplates,
                              [presetKey]: {
                                ...tpl,
                                limits: {
                                  ...tpl.limits,
                                  maxExportLinesPerPage: Number(e.target.value) || 28,
                                },
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Max Chars / Line</label>
                      <input
                        type="number"
                        min={10}
                        max={80}
                        value={tpl.limits.maxExportCharsPerLine ?? 40}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            profileTemplates: {
                              ...prev.profileTemplates,
                              [presetKey]: {
                                ...tpl,
                                limits: {
                                  ...tpl.limits,
                                  maxExportCharsPerLine: Number(e.target.value) || 40,
                                },
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Exports / Day</label>
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        value={tpl.limits.maxExportsPerDay}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            profileTemplates: {
                              ...prev.profileTemplates,
                              [presetKey]: {
                                ...tpl,
                                limits: {
                                  ...tpl.limits,
                                  maxExportsPerDay: Number(e.target.value) || 1,
                                },
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Emboss Pages / Day</label>
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        value={tpl.limits.maxEmbossPagesPerDay ?? 1}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            profileTemplates: {
                              ...prev.profileTemplates,
                              [presetKey]: {
                                ...tpl,
                                limits: {
                                  ...tpl.limits,
                                  maxEmbossPagesPerDay: Number(e.target.value) || 1,
                                },
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Default Duration</label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        disabled={tpl.defaultDurationUnit === 'unlimited'}
                        value={tpl.defaultDurationValue}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            profileTemplates: {
                              ...prev.profileTemplates,
                              [presetKey]: {
                                ...tpl,
                                defaultDurationValue: Number(e.target.value) || 1,
                              },
                            },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white font-mono disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Duration Unit</label>
                      <select
                        value={tpl.defaultDurationUnit}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            profileTemplates: {
                              ...prev.profileTemplates,
                              [presetKey]: {
                                ...tpl,
                                defaultDurationUnit: e.target.value as AccessDurationUnit,
                              },
                            },
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                      >
                        <option value="days">Days</option>
                        <option value="weeks">Weeks</option>
                        <option value="months">Months</option>
                        <option value="years">Years</option>
                        <option value="unlimited">Unlimited (Lifetime)</option>
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <button
              type="button"
              onClick={handleSaveAllPolicies}
              disabled={savingConfig}
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
            >
              Save Pre-Defined Profiles &amp; Welcome Gate Settings
            </button>
          </div>

          {/* Upgraded Email Command Center & Multi-Provider Delivery Outbox */}
          <div className="border-t border-slate-800 pt-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-slate-950 border border-slate-700 rounded-xl p-5">
              <div className="space-y-1.5 min-w-0">
                <h3 className="text-base font-bold text-white">
                  Automatic Email Delivery (Brevo, Resend, or Optional SMTP)
                </h3>
                <div
                  className={`text-xs font-mono ${
                    telemetry?.emailProviderStatus?.brevoConfigured ||
                    telemetry?.emailProviderStatus?.resendConfigured ||
                    telemetry?.emailProviderStatus?.smtpConfigured ||
                    telemetry?.emailProviderStatus?.webhookConfigured
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                  }`}
                >
                  {telemetry?.emailProviderStatus?.activeProviderLabel ||
                    'Setup required: paste a free Brevo API key below to start sending emails'}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                  Sends sign-up codes, welcome notes, password resets, and plan updates directly to each user (with a
                  copy to{' '}
                  <code className="font-mono text-emerald-300">
                    {config.alertRecipientEmail || 'rjssz@live.com'}
                  </code>
                  ). API keys and passwords stay securely on the server and are never shown again after saving.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSendTestEmail}
                  disabled={sendingTestEmail}
                  className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer"
                >
                  {sendingTestEmail
                    ? 'Sending Test Email...'
                    : `Send Test Email to ${config.alertRecipientEmail || 'rjssz@live.com'}`}
                </button>
              </div>
            </div>

            {smtpVerifyFeedback && (
              <div
                role="status"
                aria-live="polite"
                className={`p-3.5 rounded-xl border text-xs font-semibold leading-relaxed ${
                  smtpVerifyFeedback.ok
                    ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                    : 'bg-amber-950/60 border-amber-500/60 text-amber-200'
                }`}
              >
                {smtpVerifyFeedback.message}
              </div>
            )}

            {/* Step-by-Step Setup Guide (Brevo First — No Gmail/Outlook App Password or Domain Needed) */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-3">
                <h4 className="text-sm font-bold text-amber-300">
                  Quick Setup Guide (Choose Any 1 Provider)
                </h4>
                <span className="text-xs text-slate-400">
                  Free tiers available · No Gmail or Outlook password needed with Option 1
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                {/* Option 1: Brevo (Easiest — No Custom Domain or App Password Needed) */}
                <div className="p-4 rounded-lg bg-emerald-950/30 border border-emerald-500/50 space-y-2">
                  <div className="font-bold text-emerald-300">
                    1. Brevo API — Easiest (300 Free Emails/Day)
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    No Gmail/Outlook password and no custom domain required. Works with any email you already own.
                  </p>
                  <ol className="text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Create a free account at{' '}
                      <a
                        href="https://www.brevo.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-300 hover:text-amber-200 font-semibold underline"
                      >
                        brevo.com ↗
                      </a>{' '}
                      and verify your sender email (one click in your inbox).
                    </li>
                    <li>
                      Open{' '}
                      <a
                        href="https://app.brevo.com/settings/keys/api"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-300 hover:text-amber-200 font-semibold underline"
                      >
                        Brevo API Keys ↗
                      </a>
                      , create a key, and copy the <code className="text-white font-mono">xkeysib-...</code> value.
                    </li>
                    <li>
                      Paste it below and click <strong>Save &amp; Verify Brevo</strong>.
                    </li>
                  </ol>
                </div>

                {/* Option 2: Resend API */}
                <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="font-bold text-amber-300">
                    2. Resend API (3,000 Free Emails/Mo)
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Great if you own a custom domain (like <code className="font-mono text-white">sbraille.org</code>).
                    Without a verified domain, Resend only sends to your own account email.
                  </p>
                  <ol className="text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Open{' '}
                      <a
                        href="https://resend.com/api-keys"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-300 hover:text-amber-200 font-semibold underline"
                      >
                        Resend API Keys ↗
                      </a>{' '}
                      and create a free API key.
                    </li>
                    <li>
                      Paste your <code className="text-white font-mono">re_...</code> key below and click{' '}
                      <strong>Save &amp; Verify Resend</strong>.
                    </li>
                  </ol>
                </div>

                {/* Option 3: Optional Gmail / Outlook SMTP */}
                <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="font-bold text-sky-300">
                    3. Optional: Gmail / Outlook SMTP
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Only needed if you prefer sending directly through your personal mailbox. Both providers require
                    2-Step Verification and a generated App Password.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href="https://myaccount.google.com/apppasswords"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-300 hover:text-amber-200 font-semibold underline"
                    >
                      Google App Passwords ↗
                    </a>
                    <span className="text-slate-600">·</span>
                    <a
                      href="https://account.live.com/proofs/Manage"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-300 hover:text-amber-200 font-semibold underline"
                    >
                      Outlook Security ↗
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Recommended: Brevo Third-Party Email Service Card */}
            <div className="bg-slate-950 border border-emerald-500/60 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h4 className="text-sm font-bold text-emerald-300">
                    Recommended Third-Party Service: Brevo Email API
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Works over HTTPS with zero SMTP setup. Paste your key once, verify, and all SBraille emails go live.
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                    telemetry?.emailProviderStatus?.brevoConfigured
                      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {telemetry?.emailProviderStatus?.brevoConfigured ? 'Active on Server' : 'Not Connected Yet'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cfg-brevo-key" className="block text-xs font-semibold text-slate-200 mb-1">
                    Brevo API Key (starts with xkeysib-)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="cfg-brevo-key"
                      type={showSmtpPassword ? 'text' : 'password'}
                      autoComplete="off"
                      placeholder={
                        telemetry?.emailProviderStatus?.brevoApiKeySaved
                          ? 'Saved securely on server — leave blank to keep'
                          : 'xkeysib-xxxxxxxxxxxxxxxxxxxx'
                      }
                      value={config.emailSettings?.brevoApiKey || ''}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          emailSettings: {
                            ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                            brevoApiKey: e.target.value,
                          },
                        }))
                      }
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSmtpPassword((prev) => !prev)}
                      className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      {showSmtpPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {telemetry?.emailProviderStatus?.brevoApiKeySaved && (
                    <div className="mt-1 flex items-center justify-between text-[11px] text-emerald-300">
                      <span>A Brevo key is saved securely on the server.</span>
                      <button
                        type="button"
                        onClick={() => void handleSaveEmailProviderSettings(false, { clearBrevoApiKey: true })}
                        className="text-rose-300 hover:text-rose-200 underline cursor-pointer"
                      >
                        Remove Key
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="cfg-brevo-sender" className="block text-xs font-semibold text-slate-200 mb-1">
                    Verified Sender Email (must match Brevo Senders)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="cfg-brevo-sender"
                      type="email"
                      placeholder="e.g. rjssz@live.com or akabbraillepress@gmail.com"
                      value={config.emailSettings?.brevoSenderEmail || ''}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          emailSettings: {
                            ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                            brevoSenderEmail: e.target.value,
                          },
                        }))
                      }
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setConfig((prev) => ({
                          ...prev,
                          emailSettings: {
                            ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                            brevoSenderEmail: 'akabbraillepress@gmail.com',
                          },
                        }));
                        announcePolite('Set Brevo sender email to akabbraillepress@gmail.com.');
                      }}
                      className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      Use Gmail
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfig((prev) => ({
                          ...prev,
                          emailSettings: {
                            ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                            brevoSenderEmail: 'rjssz@live.com',
                          },
                        }));
                        announcePolite('Set Brevo sender email to rjssz@live.com.');
                      }}
                      className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      Use Live.com
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => void handleSaveEmailProviderSettings('brevo')}
                  disabled={savingEmailSettings}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  {savingEmailSettings ? 'Checking Brevo...' : 'Save & Verify Brevo API'}
                </button>
              </div>
            </div>

            {/* Alternative Providers: Resend, Webhook, and Optional SMTP */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Alternative Providers (Resend, HTTPS Webhook, or Optional SMTP)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Leave these blank if you are using Brevo above.
                  </p>
                </div>

                {/* 1-Click Server Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          smtpHost: 'smtp-mail.outlook.com',
                          smtpPort: 587,
                          smtpSecure: false,
                          smtpUser: prev.emailSettings?.smtpUser || 'rjssz@live.com',
                          smtpFrom: 'SBraille Team <rjssz@live.com>',
                        },
                      }));
                      announcePolite('Loaded Outlook / Live.com SMTP preset (smtp-mail.outlook.com:587) for rjssz@live.com.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-sky-900/70 hover:bg-sky-800 border border-sky-500/50 text-sky-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Preset: Outlook / Live.com
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          smtpHost: 'smtp.gmail.com',
                          smtpPort: 587,
                          smtpSecure: false,
                          smtpUser: prev.emailSettings?.smtpUser || 'akabbraillepress@gmail.com',
                          smtpFrom: `SBraille Team <${
                            prev.emailSettings?.smtpUser || 'akabbraillepress@gmail.com'
                          }>`,
                        },
                      }));
                      announcePolite('Loaded Gmail SMTP preset (smtp.gmail.com:587). Enter your 16-character Google App Password.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-900/70 hover:bg-emerald-800 border border-emerald-500/50 text-emerald-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Preset: Gmail SMTP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          smtpHost: 'smtp.office365.com',
                          smtpPort: 587,
                          smtpSecure: false,
                        },
                      }));
                      announcePolite('Loaded Microsoft 365 SMTP preset (smtp.office365.com:587).');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-900/80 hover:bg-indigo-800 border border-indigo-500/50 text-indigo-100 text-xs font-bold cursor-pointer"
                  >
                    Preset: Microsoft 365
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="cfg-resend-key" className="block text-xs font-semibold text-slate-200 mb-1">
                    Resend API Key (Optional)
                  </label>
                  <input
                    id="cfg-resend-key"
                    type={showSmtpPassword ? 'text' : 'password'}
                    autoComplete="off"
                    placeholder={
                      telemetry?.emailProviderStatus?.resendApiKeySaved
                        ? 'Saved securely on server — leave blank to keep'
                        : 're_xxxxxxxxxxxxxxxxx'
                    }
                    value={config.emailSettings?.resendApiKey || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          resendApiKey: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                  />
                  {telemetry?.emailProviderStatus?.resendApiKeySaved && (
                    <div className="mt-1 flex items-center justify-between text-[11px] text-emerald-300">
                      <span>Saved on server.</span>
                      <button
                        type="button"
                        onClick={() => void handleSaveEmailProviderSettings(false, { clearResendApiKey: true })}
                        className="text-rose-300 hover:text-rose-200 underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="cfg-webhook-url" className="block text-xs font-semibold text-slate-200 mb-1">
                    HTTPS Email Webhook URL (Optional)
                  </label>
                  <input
                    id="cfg-webhook-url"
                    type="url"
                    placeholder="https://hooks.zapier.com/..."
                    value={config.emailSettings?.webhookUrl || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          webhookUrl: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-smtp-from" className="block text-xs font-semibold text-slate-200 mb-1">
                    Sender Display Header (From)
                  </label>
                  <input
                    id="cfg-smtp-from"
                    type="text"
                    placeholder="SBraille Team <rjssz@live.com>"
                    value={config.emailSettings?.smtpFrom || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          smtpFrom: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="cfg-smtp-host" className="block text-xs font-semibold text-slate-200 mb-1">
                    SMTP Server Host
                  </label>
                  <input
                    id="cfg-smtp-host"
                    type="text"
                    placeholder="e.g. smtp-mail.outlook.com"
                    value={config.emailSettings?.smtpHost || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          smtpHost: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-smtp-port" className="block text-xs font-semibold text-slate-200 mb-1">
                    SMTP Port (587 or 465)
                  </label>
                  <input
                    id="cfg-smtp-port"
                    type="number"
                    min={1}
                    max={65535}
                    value={config.emailSettings?.smtpPort ?? 587}
                    onChange={(e) => {
                      const portNum = Number(e.target.value) || 587;
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          smtpPort: portNum,
                          smtpSecure: portNum === 465,
                        },
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-smtp-user" className="block text-xs font-semibold text-slate-200 mb-1">
                    SMTP Username
                  </label>
                  <input
                    id="cfg-smtp-user"
                    type="text"
                    placeholder="e.g. rjssz@live.com"
                    value={config.emailSettings?.smtpUser || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          smtpUser: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-smtp-pass" className="block text-xs font-semibold text-slate-200 mb-1">
                    SMTP / App Password
                  </label>
                  <input
                    id="cfg-smtp-pass"
                    type={showSmtpPassword ? 'text' : 'password'}
                    autoComplete="off"
                    placeholder={
                      telemetry?.emailProviderStatus?.smtpPassSaved
                        ? 'Saved on server — leave blank'
                        : '16-char App Password'
                    }
                    value={config.emailSettings?.smtpPass || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          smtpPass: e.target.value,
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                  />
                  {telemetry?.emailProviderStatus?.smtpPassSaved && (
                    <div className="mt-1 flex items-center justify-between text-[11px] text-emerald-300">
                      <span>Saved on server.</span>
                      <button
                        type="button"
                        onClick={() => void handleSaveEmailProviderSettings(false, { clearSmtpPass: true })}
                        className="text-rose-300 hover:text-rose-200 underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.emailSettings?.enableDirectMxDelivery !== false}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        emailSettings: {
                          ...(prev.emailSettings || DEFAULT_ADMIN_EMAIL_SETTINGS),
                          enableDirectMxDelivery: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 rounded text-emerald-500"
                  />
                  <span>
                    Try direct mail lookup as a fallback when no provider above is configured
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveEmailProviderSettings(false)}
                    disabled={savingEmailSettings}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs cursor-pointer"
                  >
                    {savingEmailSettings ? 'Saving...' : 'Save Settings'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveEmailProviderSettings('resend')}
                    disabled={savingEmailSettings}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Save &amp; Verify Resend
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveEmailProviderSettings('smtp')}
                    disabled={savingEmailSettings}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-100 border border-slate-600 font-bold text-xs cursor-pointer"
                  >
                    Save &amp; Verify SMTP
                  </button>
                </div>
              </div>
            </div>

            {/* Compose & Send Custom Official Email to Any User or Address */}
            <form
              onSubmit={handleSendCustomEmail}
              className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Compose &amp; Send Official SBraille Email (To Any User + CC {config.alertRecipientEmail || 'rjssz@live.com'})
                  </h4>
                  <span className="text-xs text-slate-400">
                    Select a registered user to auto-fill their details, or click a 1-click message template
                  </span>
                </div>

                {/* 1-Click Message Body Templates */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const targetName = customEmailName || 'Valued SBraille User';
                      setCustomEmailSubject(
                        `Your SBraille Full Pro Edition Is Now Active — Welcome, ${targetName}!`
                      );
                      setCustomEmailMessage(
                        `It is a pleasure to let you know that I have upgraded your SBraille v1.0 account to the Full Professional & Institutional Edition!\n\nYou now have complete, unrestricted access to all 330+ world languages, 372 Braille tables, our Custom Braille Table Editor, 260 hardware embossers, Sighted Proofreading PDFs, PEF XML digital press output, and unlimited multi-page book exporting and embossing in a single batch.\n\nSimply open SBraille (or click "Sync Status" on your Account screen) to enjoy your new Pro features right away.`
                      );
                      announcePolite('Loaded humanized Pro Upgrade Approved email template.');
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-900/80 hover:bg-emerald-800 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold cursor-pointer"
                  >
                    Template: Pro Upgrade Approved
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetName = customEmailName || 'Valued SBraille User';
                      setCustomEmailSubject(
                        `Your Complimentary 1-Day SBraille Pro Trial Is Live, ${targetName}!`
                      );
                      setCustomEmailMessage(
                        `I have just activated a complimentary 1-Day (24-Hour) Full Pro Trial on your SBraille v1.0 account so you can experience SBraille at its full potential!\n\nDuring the next 24 hours, you can test unlimited multi-page book batch exporting and embossing, create custom dot rules in the Custom Braille Table Editor, generate Sighted Proofreading PDFs, and preview wide Braille displays up to 80 cells.\n\nWhen your 24-hour trial concludes, your account will smoothly return to your Free Forever Personal Edition so you never lose access to your everyday Braille workspace.`
                      );
                      announcePolite('Loaded humanized 1-Day Pro Trial Activated email template.');
                    }}
                    className="px-2.5 py-1 rounded bg-amber-900/80 hover:bg-amber-800 border border-amber-500/40 text-amber-200 text-[11px] font-bold cursor-pointer"
                  >
                    Template: 1-Day Pro Trial
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetName = customEmailName || 'Valued SBraille User';
                      setCustomEmailSubject(
                        `Welcome to SBraille v1.0, ${targetName} — Your Account & Transcriber Details`
                      );
                      setCustomEmailMessage(
                        `A very warm welcome to SBraille v1.0! Your account is active and ready whenever you open the Braille transcriber.\n\nBelow you will find your sign-in username, reference license code, and active edition summary. Remember that you can check "Sign in automatically next time you open SBraille" on the sign-in screen so your transcriber opens directly into your workspace every time.\n\nIf you ever have any questions or would like to try a complimentary 1-Day Full Pro Trial, simply reply to this email or message the SBraille Team on WhatsApp at +92 300 5155202.`
                      );
                      announcePolite('Loaded humanized Welcome & Account Details email template.');
                    }}
                    className="px-2.5 py-1 rounded bg-sky-900/80 hover:bg-sky-800 border border-sky-500/40 text-sky-200 text-[11px] font-bold cursor-pointer"
                  >
                    Template: Account Welcome
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="custom-email-user-select" className="block text-xs text-slate-300 mb-1">
                    Select Registered User (Optional Auto-Fill)
                  </label>
                  <select
                    id="custom-email-user-select"
                    value={customEmailUserId}
                    onChange={(e) => {
                      const uid = e.target.value;
                      setCustomEmailUserId(uid);
                      const found = usersList.find((u) => u.id === uid);
                      if (found) {
                        setCustomEmailTo(found.email);
                        setCustomEmailName(found.fullName);
                        setCustomEmailSubject(
                          `SBraille v1.0 — Official Account & License Details (@${found.username || 'user'}) for ${found.fullName}`
                        );
                        if (!customEmailMessage.trim()) {
                          setCustomEmailMessage(
                            `Your SBraille v1.0 account (@${found.username || found.email}) is active under the ${
                              found.profileId === 'full-access'
                                ? 'Full Professional & Institutional License'
                                : 'Personal Use Only (Free Lifetime Edition)'
                            }. Please find your complete account details below.`
                          );
                        }
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                  >
                    <option value="">-- Choose User or Type Manually --</option>
                    {usersList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} (@{u.username || 'user'} · {u.email}) — Code: {u.accessCode || 'None'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="custom-email-to" className="block text-xs text-slate-300 mb-1">
                    Recipient E-Mail Address (Required)
                  </label>
                  <input
                    id="custom-email-to"
                    type="email"
                    required
                    placeholder="user@example.com"
                    value={customEmailTo}
                    onChange={(e) => setCustomEmailTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="custom-email-name" className="block text-xs text-slate-300 mb-1">
                    Recipient Full Name
                  </label>
                  <input
                    id="custom-email-name"
                    type="text"
                    placeholder="Recipient Name"
                    value={customEmailName}
                    onChange={(e) => setCustomEmailName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-5">
                  <label htmlFor="custom-email-subject" className="block text-xs text-slate-300 mb-1">
                    Email Subject Line
                  </label>
                  <input
                    id="custom-email-subject"
                    type="text"
                    required
                    value={customEmailSubject}
                    onChange={(e) => setCustomEmailSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>

                <div className="lg:col-span-7">
                  <label htmlFor="custom-email-body" className="block text-xs text-slate-300 mb-1">
                    Custom Message Body (Professional header, license summary &amp; contact footer added automatically)
                  </label>
                  <textarea
                    id="custom-email-body"
                    rows={3}
                    required
                    placeholder="Write your official message, license instructions, or response here..."
                    value={customEmailMessage}
                    onChange={(e) => setCustomEmailMessage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customEmailIncludeLicense}
                    onChange={(e) => setCustomEmailIncludeLicense(e.target.checked)}
                    className="h-4 w-4 rounded text-emerald-500"
                  />
                  <span>
                    Include selected user&rsquo;s Username, Reference Code, Profile, Duration &amp; Limits table automatically
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  {customEmailTo.trim() && (
                    <>
                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                          customEmailTo.trim()
                        )}&cc=${encodeURIComponent(
                          config.alertRecipientEmail || 'rjssz@live.com'
                        )}&su=${encodeURIComponent(customEmailSubject)}&body=${encodeURIComponent(
                          customEmailMessage
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs whitespace-nowrap"
                      >
                        Compose in Gmail Web
                      </a>
                      <a
                        href={`https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(
                          customEmailTo.trim()
                        )}&cc=${encodeURIComponent(
                          config.alertRecipientEmail || 'rjssz@live.com'
                        )}&subject=${encodeURIComponent(customEmailSubject)}&body=${encodeURIComponent(
                          customEmailMessage
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-lg bg-sky-900/80 hover:bg-sky-800 border border-sky-700 text-sky-100 font-semibold text-xs whitespace-nowrap"
                      >
                        Compose in Outlook / Live Web
                      </a>
                    </>
                  )}
                  <button
                    type="submit"
                    disabled={sendingCustomEmail}
                    className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs whitespace-nowrap cursor-pointer"
                  >
                    {sendingCustomEmail
                      ? 'Dispatching Official Email...'
                      : `Send Official Email to User & ${config.alertRecipientEmail || 'rjssz@live.com'}`}
                  </button>
                </div>
              </div>
            </form>

            {/* Dispatched Emails Outbox List */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-white">
                Dispatched Official License, Verification &amp; Registration Emails ({emailAlertsList.length} Logged)
              </h4>
              {emailAlertsList.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No email alerts generated yet. Whenever a user signs up, confirms their email, requests a Pro upgrade,
                  or whenever you approve, upgrade, or assign a license to a user, a professionally written email with
                  complete details is dispatched to both the user and {config.alertRecipientEmail || 'rjssz@live.com'}{' '}
                  and logged here.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[34rem] overflow-y-auto pr-1">
                  {emailAlertsList.slice(0, 35).map((alert) => {
                    const isPreviewOpen = previewEmailAlertId === alert.id;
                    const recipientsDisplay =
                      Array.isArray(alert.recipientList) && alert.recipientList.length > 0
                        ? alert.recipientList.join(' & ')
                        : alert.ccEmail
                        ? `${alert.ccEmail} & ${alert.toEmail}`
                        : alert.toEmail;
                    const primaryTo = alert.userEmail || alert.ccEmail || alert.toEmail;
                    const ccCopy =
                      primaryTo !== alert.toEmail ? `&cc=${encodeURIComponent(alert.toEmail)}` : '';
                    const waDigits = (alert.userWhatsapp || '').replace(/[^0-9]/g, '');
                    return (
                      <div
                        key={alert.id}
                        className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded font-extrabold text-[11px] uppercase ${
                                  alert.deliveryStatus === 'dispatched'
                                    ? 'bg-emerald-900/80 text-emerald-200 border border-emerald-700'
                                    : 'bg-amber-900/80 text-amber-200 border border-amber-700'
                                }`}
                              >
                                {alert.deliveryStatus === 'dispatched' ? 'DISPATCHED' : 'OUTBOX READY'}
                              </span>
                              {alert.providerUsed && (
                                <span className="text-[11px] font-mono text-slate-400">
                                  via {alert.providerUsed}
                                </span>
                              )}
                              <span className="font-bold text-white">{alert.subject}</span>
                            </div>
                            <div className="text-sky-300 font-semibold">
                              Recipients: {recipientsDisplay}
                            </div>
                            <div className="text-slate-300 font-mono">
                              User: {alert.userFullName} ({alert.userWhatsapp}) · IP: {alert.ipAddress} · PKT:{' '}
                              {formatPakistanStandardTime(alert.createdAt)}
                            </div>
                            <div className="text-emerald-300">{alert.deliveryDetail}</div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleRetryEmailAlert(alert.id)}
                              disabled={retryingEmailId === alert.id}
                              className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-bold whitespace-nowrap cursor-pointer"
                            >
                              {retryingEmailId === alert.id ? 'Re-Sending...' : 'Re-Send via Server'}
                            </button>
                            <a
                              href={`https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(
                                primaryTo
                              )}${
                                primaryTo !== alert.toEmail ? `&cc=${encodeURIComponent(alert.toEmail)}` : ''
                              }&subject=${encodeURIComponent(alert.subject)}&body=${encodeURIComponent(
                                alert.bodyText
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded bg-sky-900 hover:bg-sky-800 text-sky-100 font-semibold whitespace-nowrap"
                              title="Send immediately via Outlook / Live.com WebMail"
                            >
                              Outlook / Live Web
                            </a>
                            <a
                              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                                primaryTo
                              )}${
                                primaryTo !== alert.toEmail ? `&cc=${encodeURIComponent(alert.toEmail)}` : ''
                              }&su=${encodeURIComponent(alert.subject)}&body=${encodeURIComponent(
                                alert.bodyText
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold whitespace-nowrap"
                              title="Send immediately via Gmail Web"
                            >
                              Gmail Web
                            </a>
                            <a
                              href={`mailto:${encodeURIComponent(primaryTo)}?subject=${encodeURIComponent(
                                alert.subject
                              )}${ccCopy}&body=${encodeURIComponent(alert.bodyText)}`}
                              className="px-2.5 py-1.5 rounded bg-indigo-900 hover:bg-indigo-800 text-white font-semibold whitespace-nowrap"
                            >
                              Mail App
                            </a>
                            {waDigits.length >= 7 && (
                              <a
                                href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                                  alert.bodyText
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 rounded bg-emerald-900/90 hover:bg-emerald-800 text-emerald-100 font-semibold whitespace-nowrap"
                              >
                                Send on WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(alert.bodyText);
                                announcePolite(`Copied full email text for "${alert.subject}".`);
                              }}
                              className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Copy Email
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewEmailAlertId(isPreviewOpen ? null : alert.id)
                              }
                              aria-expanded={isPreviewOpen}
                              className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold whitespace-nowrap cursor-pointer"
                            >
                              {isPreviewOpen ? 'Hide Body' : 'Preview Email'}
                            </button>
                          </div>
                        </div>
                        {isPreviewOpen && (
                          <div className="pt-2 border-t border-slate-800">
                            <textarea
                              readOnly
                              rows={14}
                              aria-label={`Full email content for ${alert.subject}`}
                              value={alert.bodyText}
                              className="w-full p-3 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs leading-relaxed"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ====================================================================
            SECTION 5: PUBLISH OFFLINE UPDATE RELEASE (PKT) (Alt+5)
           ==================================================================== */}
        <section
          aria-labelledby="admin-sec-5-release"
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5 scroll-mt-16"
        >
          <div className="border-b border-slate-800 pb-3">
            <h2
              id="admin-sec-5-release"
              tabIndex={-1}
              className="text-xl font-bold text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              5. Publish Offline Update Release in Pakistan Standard Time (Alt+5)
            </h2>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950 border border-slate-800 rounded-lg p-4 tabular-nums">
            <div>
              <dt className="text-xs text-slate-400">Active Version</dt>
              <dd className="text-lg font-bold text-white mt-1">v{config.releaseInfo.version}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Active Build ID</dt>
              <dd className="text-sm font-mono font-bold text-emerald-300 mt-1">{config.releaseInfo.buildId}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">SBraille Latest Updated (PKT)</dt>
              <dd className="text-sm font-bold text-emerald-300 mt-1">
                {formatPakistanStandardTime(config.releaseInfo.updatedAt)}
              </dd>
            </div>
          </dl>

          <form onSubmit={handlePublishOfflineRelease} className="space-y-4">
            <div>
              <label htmlFor="release-version-input" className="block text-sm font-semibold text-slate-200 mb-1">
                Release Version Label
              </label>
              <input
                id="release-version-input"
                type="text"
                value={releaseVersionInput}
                onChange={(e) => setReleaseVersionInput(e.target.value)}
                className="w-full sm:w-64 px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="release-notes-input" className="block text-sm font-semibold text-slate-200 mb-1">
                Release Notes (Announced to users checking for updates)
              </label>
              <textarea
                id="release-notes-input"
                rows={2}
                value={releaseNotesInput}
                onChange={(e) => setReleaseNotesInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={publishingRelease}
              className="px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-sm"
            >
              {publishingRelease ? 'Publishing PKT Release...' : 'Publish New Offline Release Timestamp Now (PKT)'}
            </button>
          </form>
        </section>

        {/* ====================================================================
            SECTION 6: BRAILLE TABLES, GLOBAL CONTRACTIONS, EMBOSSER DEFAULTS & LICENSE KEYS (Alt+6)
           ==================================================================== */}
        <section
          aria-labelledby="admin-sec-6-braille"
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6 scroll-mt-16"
        >
          <div className="border-b border-slate-800 pb-3">
            <h2
              id="admin-sec-6-braille"
              tabIndex={-1}
              className="text-xl font-bold text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              6. Braille Tables, Global Contractions by Dot Numbers &amp; Embosser Defaults (Alt+6)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="admin-default-table" className="block text-sm font-semibold text-slate-200 mb-1">
                Default Active Braille Table ({allTables.length} Tables)
              </label>
              <select
                id="admin-default-table"
                value={config.brailleDefaults.defaultTableId}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    brailleDefaults: { ...prev.brailleDefaults, defaultTableId: e.target.value },
                  }))
                }
                className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
              >
                {allTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.grade})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="default-embosser-select" className="block text-sm font-semibold text-slate-200 mb-1">
                Default Embosser ({EMBOSSER_CATALOG.length} Models)
              </label>
              <select
                id="default-embosser-select"
                value={config.hardwareDefaults.defaultEmbosserId}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    hardwareDefaults: { ...prev.hardwareDefaults, defaultEmbosserId: e.target.value },
                  }))
                }
                className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
              >
                {EMBOSSER_CATALOG.map((emb) => (
                  <option key={emb.id} value={emb.id}>
                    {emb.brand} — {emb.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="default-paper-preset" className="block text-sm font-semibold text-slate-200 mb-1">
                Default Paper Size
              </label>
              <select
                id="default-paper-preset"
                value={config.hardwareDefaults.defaultPaperPreset}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    hardwareDefaults: {
                      ...prev.hardwareDefaults,
                      defaultPaperPreset: e.target.value as '11.5x12' | '11x11.5' | 'A4' | 'Letter',
                    },
                  }))
                }
                className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
              >
                <option value="11.5x12">11.5 x 12 in (Standard Braille Fanfold)</option>
                <option value="11x11.5">11 x 11.5 in (Narrow Tractor Fanfold)</option>
                <option value="A4">A4 Braille Sheet</option>
                <option value="Letter">US Letter Braille Sheet</option>
              </select>
            </div>
          </div>

          {/* Add Global Contraction Form */}
          <div className="border-t border-slate-800 pt-5 space-y-4">
            <h3 className="text-base font-bold text-white">
              Add or Override a Global Contraction Rule by Dot Numbers (Applied to All Users)
            </h3>

            <form onSubmit={handleAddGlobalBrailleRule} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="grule-table" className="block text-xs font-semibold text-slate-200 mb-1">
                  Target Braille Table
                </label>
                <select
                  id="grule-table"
                  value={ruleTableId}
                  onChange={(e) => setRuleTableId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
                >
                  {allTables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="grule-text" className="block text-xs font-semibold text-slate-200 mb-1">
                  Word, Prefix, or Religious Sign (Required)
                </label>
                <input
                  id="grule-text"
                  type="text"
                  required
                  placeholder="e.g., حضرت or تعالیٰ"
                  value={ruleSourceText}
                  onChange={(e) => setRuleSourceText(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="grule-dots" className="block text-xs font-semibold text-slate-200 mb-1">
                  Braille Dot Numbers (Separate cells with spaces, e.g. 156 1246 256)
                </label>
                <input
                  id="grule-dots"
                  type="text"
                  required
                  placeholder="e.g., 156 1246 256"
                  value={ruleDotsInput}
                  onChange={(e) => setRuleDotsInput(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm font-mono"
                />
              </div>

              <div>
                <label htmlFor="grule-note" className="block text-xs font-semibold text-slate-200 mb-1">
                  Rule Description (Optional)
                </label>
                <input
                  id="grule-note"
                  type="text"
                  placeholder="e.g., Urdu Pakistan Grade 2 Official Sign"
                  value={ruleNote}
                  onChange={(e) => setRuleNote(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>

              {ruleDotsInput.trim() && (
                <div
                  role="status"
                  aria-live="polite"
                  className="sm:col-span-2 p-3 rounded-lg bg-slate-950 border border-slate-800 text-sm"
                >
                  {parsedRulePreview.error ? (
                    <span className="text-red-400 font-semibold">{parsedRulePreview.error}</span>
                  ) : (
                    <span className="text-emerald-300">
                      Live Dot Preview: <strong>{parsedRulePreview.unicode}</strong> ({parsedRulePreview.dotsLabel},{' '}
                      {parsedRulePreview.cellCount} {parsedRulePreview.cellCount === 1 ? 'cell' : 'cells'})
                    </span>
                  )}
                </div>
              )}

              <div className="sm:col-span-2 flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
                >
                  Publish Global Braille Rule
                </button>
                <button
                  type="button"
                  onClick={handleSaveAllPolicies}
                  disabled={savingConfig}
                  className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm"
                >
                  Save Table &amp; Embosser Defaults
                </button>
              </div>
            </form>

            {config.globalCustomRules.length > 0 && (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left border-collapse text-sm" aria-label="Published Global Braille Rules">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                      <th scope="col" className="py-2 px-3">Table</th>
                      <th scope="col" className="py-2 px-3">Source Text</th>
                      <th scope="col" className="py-2 px-3">Dot Numbers</th>
                      <th scope="col" className="py-2 px-3">Braille Cells</th>
                      <th scope="col" className="py-2 px-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {config.globalCustomRules.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-300">{r.tableId}</td>
                        <th scope="row" className="py-2.5 px-3 font-bold text-white">
                          {r.text}
                        </th>
                        <td className="py-2.5 px-3 font-mono text-emerald-300">{r.dotsInput}</td>
                        <td className="py-2.5 px-3 text-lg">{asciiToUnicode(r.ascii)}</td>
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => handleDeleteGlobalBrailleRule(r.id, r.text)}
                            className="px-2.5 py-1 rounded bg-red-950 hover:bg-red-900 text-xs font-semibold text-red-200"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* ====================================================================
            SECTION 7: BROADCAST BANNER, ADMIN PASSWORD & PKT AUDIT LOG (Alt+7)
           ==================================================================== */}
        <section
          aria-labelledby="admin-sec-7-security"
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6 scroll-mt-16"
        >
          <div className="border-b border-slate-800 pb-3">
            <h2
              id="admin-sec-7-security"
              tabIndex={-1}
              className="text-xl font-bold text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 rounded"
            >
              7. User Broadcast Banner, Admin Password &amp; PKT Audit Log (Alt+7)
            </h2>
          </div>

          {/* Broadcast Banner Settings */}
          <div className="space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.audioAndBroadcast.broadcastBannerEnabled}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    audioAndBroadcast: {
                      ...prev.audioAndBroadcast,
                      broadcastBannerEnabled: e.target.checked,
                    },
                  }))
                }
                className="h-5 w-5 rounded text-emerald-500"
              />
              <span className="font-semibold text-white">
                Show Live Broadcast Announcement Banner on SBraille User App
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="broadcast-title" className="block text-xs font-semibold text-slate-200 mb-1">
                  Announcement Heading Title
                </label>
                <input
                  id="broadcast-title"
                  type="text"
                  value={config.audioAndBroadcast.broadcastBannerTitle}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      audioAndBroadcast: {
                        ...prev.audioAndBroadcast,
                        broadcastBannerTitle: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>
              <div>
                <label htmlFor="broadcast-message" className="block text-xs font-semibold text-slate-200 mb-1">
                  Broadcast Message
                </label>
                <input
                  id="broadcast-message"
                  type="text"
                  placeholder="Enter announcement message for users..."
                  value={config.audioAndBroadcast.broadcastBannerMessage}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      audioAndBroadcast: {
                        ...prev.audioAndBroadcast,
                        broadcastBannerMessage: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>
            </div>
          </div>

          {/* Admin Password Rotation */}
          <div className="border-t border-slate-800 pt-5">
            <h3 className="text-base font-bold text-white mb-3">
              Rotate Administrator Password &amp; Manage Sessions
            </h3>
            <form onSubmit={handleChangeAdminPassword} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="sec-new-username" className="block text-xs font-semibold text-slate-200 mb-1">
                  Administrator Username
                </label>
                <input
                  id="sec-new-username"
                  type="text"
                  value={newAdminUsernameInput}
                  onChange={(e) => setNewAdminUsernameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="sec-current-pass" className="block text-xs font-semibold text-slate-200 mb-1">
                  Current Password
                </label>
                <input
                  id="sec-current-pass"
                  type={showSecurityPasswords ? 'text' : 'password'}
                  value={currentPasswordInput}
                  onChange={(e) => setCurrentPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="sec-new-pass" className="block text-xs font-semibold text-slate-200 mb-1">
                  New Password (Min 8 chars)
                </label>
                <input
                  id="sec-new-pass"
                  type={showSecurityPasswords ? 'text' : 'password'}
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm"
                />
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  aria-pressed={showSecurityPasswords}
                  onClick={() => setShowSecurityPasswords((prev) => !prev)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200"
                >
                  {showSecurityPasswords ? 'Hide Passwords' : 'Show Passwords'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
                >
                  Update Admin Password
                </button>
                <button
                  type="button"
                  onClick={handleRevokeAllOtherSessions}
                  className="px-4 py-2.5 rounded-lg bg-amber-900/80 hover:bg-amber-800 border border-amber-700 text-amber-100 font-semibold text-sm"
                >
                  Revoke Other Admin Sessions
                </button>
                <button
                  type="button"
                  onClick={handleClearAudioCaches}
                  className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm"
                >
                  Purge In-Memory TTS Caches
                </button>
              </div>
            </form>
          </div>

          {/* Security Audit Log in PKT */}
          <div className="border-t border-slate-800 pt-4">
            <h3 className="text-base font-bold text-white mb-3">
              Security Audit Log (Pakistan Standard Time — PKT)
            </h3>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums" aria-label="Administrator Audit Log">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 uppercase">
                    <th scope="col" className="py-2 px-3">Timestamp (PKT)</th>
                    <th scope="col" className="py-2 px-3">Actor</th>
                    <th scope="col" className="py-2 px-3">Action</th>
                    <th scope="col" className="py-2 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {auditLog.slice(0, 40).map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2 px-3 font-mono text-slate-300 whitespace-nowrap">
                        {formatPakistanStandardTime(entry.timestamp)}
                      </td>
                      <td className="py-2 px-3 font-mono text-emerald-300">{entry.actor}</td>
                      <th scope="row" className="py-2 px-3 font-semibold text-white">
                        {entry.action}
                      </th>
                      <td className="py-2 px-3 text-slate-300">{entry.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer role="contentinfo" className="bg-slate-900 border-t border-slate-800 px-4 sm:px-8 py-4 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <FooterCopyrightUpdates compact />
          <span className="text-xs text-slate-400">Unified Control Panel (/controls)</span>
        </div>
      </footer>
    </div>
  );
};
