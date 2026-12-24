export const MANDATORY_SBRAILLE_LAST_LINE = 'SBraille +923005155202';

export interface GlobalCustomBrailleRule {
  id: string;
  tableId: string;
  text: string;
  dotsInput: string;
  ascii: string;
  note: string;
  createdAt: string;
}

export type InstitutionalLicensePlan =
  | 'Personal Pro Plan (PKR 50,000/yr)'
  | 'NGO Plan — Organizations for the Blind (PKR 100,000/yr)'
  | 'Commercial Market Plan (PKR 150,000/yr)'
  | 'Pay-As-You-Go Book Conversion'
  | 'International Custom Quote'
  | 'School / Institute'
  | 'University / College'
  | 'Bank / Enterprise'
  | 'Braille Press';

export interface InstitutionalLicenseRecord {
  id: string;
  code: string;
  organization: string;
  plan: InstitutionalLicensePlan;
  maxSeats: number;
  expiresAt: string;
  active: boolean;
  createdAt: string;
}

export type UserProfilePresetId =
  | 'personal-trial'
  | 'personal-free'
  | 'full-access'
  | 'custom';

export type AccessDurationUnit =
  | 'minutes'
  | 'hours'
  | 'days'
  | 'weeks'
  | 'months'
  | 'years'
  | 'unlimited';

export interface UserFeaturePermissions {
  allowBrailleTranslation: boolean;
  allowFileImport: boolean;
  allowSaveExport: boolean;
  allowEmbossingDisplayMode?: boolean;
  allowProofreadPdf: boolean;
  allowPefExport: boolean;
  allowHardwareEmbossing: boolean;
  allowCustomTables: boolean;
  allowMultiPageBatchExport?: boolean;
  allowUnlimitedDisplayCells?: boolean;
  allowBatchBookConversion?: boolean;
  allowCloudAudioAndTour?: boolean;
}

export interface UserUsageLimits {
  maxBrailleDisplayCells?: number;
  maxPagesPerDocument: number;
  maxExportLinesPerPage?: number;
  maxExportCharsPerLine?: number;
  maxFileSizeMb: number;
  maxExportsPerDay: number;
  maxEmbossPagesPerDay?: number;
  enforcePersonalWatermark: boolean;
}

export interface PredefinedUserProfileTemplate {
  id: UserProfilePresetId;
  name: string;
  description: string;
  defaultDurationValue: number;
  defaultDurationUnit: AccessDurationUnit;
  features: UserFeaturePermissions;
  limits: UserUsageLimits;
}

export type UserRequestType = 'ask-to-join' | 'try-before-buy';
export type UserAccountStatus = 'active' | 'pending-approval' | 'banned' | 'expired';

export interface UserDeviceAndIpInfo {
  ipAddress: string;
  userAgent: string;
  platformOs: string;
  browserName: string;
  screenResolution: string;
  language: string;
  timezone: string;
}

export interface RegisteredSBrailleUser {
  id: string;
  userToken: string;
  username?: string;
  passwordHash?: string;
  passwordSalt?: string;
  emailVerified?: boolean;
  emailVerificationCode?: string;
  passwordResetCodeHash?: string;
  passwordResetCodeSalt?: string;
  passwordResetExpiresAt?: string | null;
  passwordResetAttempts?: number;
  fullName: string;
  countryCode: string;
  whatsappNumber: string;
  fullWhatsapp: string;
  email: string;
  accountType?: string;
  organizationName?: string;
  gender?: string;
  dateOfBirth?: string;
  city?: string;
  country?: string;
  cityCountry?: string;
  messageForShahid?: string;
  requestType: UserRequestType;
  status: UserAccountStatus;
  profileId: UserProfilePresetId;
  proUpgradeStatus?: 'none' | 'pending' | 'approved';
  proUpgradeRequestedAt?: string | null;
  proUpgradeMessage?: string;
  organizationLicenseId?: string;
  organizationPlan?: InstitutionalLicenseRecord['plan'];
  organizationMaxSeats?: number;
  durationValue: number;
  durationUnit: AccessDurationUnit;
  accessGrantedAt: string;
  accessExpiresAt: string | null; // null means unlimited lifetime
  bannedUntil: string | null;
  banReason: string;
  features: UserFeaturePermissions;
  limits: UserUsageLimits;
  createdAt: string;
  lastActiveAt: string;
  totalActiveSeconds: number;
  sessionCount: number;
  exportsTodayCount: number;
  embossPagesTodayCount?: number;
  lastQuotaDate?: string;
  deviceInfo: UserDeviceAndIpInfo;
  adminNotes: string;
  isMasterAccount?: boolean;
  accessCode?: string;
  previousProProfileId?: UserProfilePresetId;
  proExpiredAndShiftedAt?: string | null;
  oneDayTrialClaimed?: boolean;
  oneDayTrialClaimedAt?: string | null;
  oneDayTrialExpiresAt?: string | null;
  oneDayTrialSource?: 'whatsapp' | 'admin' | null;
}

export interface RetainedUserFile24h {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  userWhatsapp: string;
  userIp: string;
  fileName: string;
  sourceAction: 'opened-file' | 'saved-draft' | 'exported-document' | 'live-workspace';
  tableId: string;
  editorMode: 'braille' | 'print';
  printText: string;
  brailleAscii: string;
  pageCount: number;
  charCount: number;
  sizeBytes: number;
  createdAt: string;
  expiresAt: string; // createdAt + 24 hours
}

export type AdminEmailEventType =
  | 'registration'
  | 'email-verification'
  | 'pro-upgrade-request'
  | 'approved-or-created'
  | 'upgraded-or-updated'
  | 'license-assigned'
  | 'one-day-trial-activated'
  | 'pro-expired-shifted-personal'
  | 'custom-email'
  | 'test-email';

export interface AdminEmailAlertRecord {
  id: string;
  toEmail: string;
  ccEmail?: string;
  recipientList?: string[];
  eventType?: AdminEmailEventType;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  providerUsed?: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  userWhatsapp: string;
  requestType: UserRequestType;
  ipAddress: string;
  deviceSummary: string;
  createdAt: string;
  deliveryStatus: 'dispatched' | 'queued-relay';
  deliveryDetail: string;
}

export interface AdminEmailSettings {
  brevoApiKey?: string;
  brevoSenderEmail?: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  resendApiKey: string;
  webhookUrl: string;
  enableDirectMxDelivery: boolean;
}

export interface AdminSystemConfig {
  requireWelcomeScreenGate: boolean;
  alertRecipientEmail: string;
  emailSettings?: AdminEmailSettings;
  profileTemplates: Record<UserProfilePresetId, PredefinedUserProfileTemplate>;
  licensing: {
    enforcePersonalLimits: boolean;
    personalMaxPagesPerExport: number;
    personalMaxFileSizeMb: number;
    allowPersonalHardwareEmbossing: boolean;
    allowPersonalProofreadPdf: boolean;
    allowPersonalPefExport: boolean;
    personalExportFooterNotice: string;
    licenseSupportContact: string;
  };
  brailleDefaults: {
    defaultTableId: string;
    defaultEditorMode: 'braille' | 'print';
    defaultDisplayMode: 'dots' | 'ascii' | 'unicode-print';
    allowUserTableCustomisation: boolean;
    allowExportUnknownCharAssignment: boolean;
  };
  hardwareDefaults: {
    defaultEmbosserId: string;
    defaultPaperPreset: '11.5x12' | '11x11.5' | 'A4' | 'Letter';
    defaultLinesPerPage: number;
    defaultCharsPerLine: number;
    defaultTopMargin: number;
    defaultLeftBindingMargin: number;
    enableWebUsbEmbossing: boolean;
    enableWebSerialEmbossing: boolean;
    enableNetwork9100Embossing: boolean;
  };
  audioAndBroadcast: {
    welcomeAnnouncementDefaultOn: boolean;
    exitFarewellAnnouncementEnabled: boolean;
    broadcastBannerEnabled: boolean;
    broadcastBannerTitle: string;
    broadcastBannerMessage: string;
    broadcastBannerTone: 'info' | 'emerald' | 'amber';
  };
  globalCustomRules: GlobalCustomBrailleRule[];
  licenses: InstitutionalLicenseRecord[];
  releaseInfo: {
    version: string;
    buildId: string;
    updatedAt: string;
    releaseNotes: string;
  };
  securityPolicy: {
    sessionTimeoutMinutes: number;
    maxFailedAttemptsBeforeLockout: number;
    lockoutDurationMinutes: number;
  };
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
  status: 'success' | 'warning' | 'error';
}

export interface AdminTelemetrySummary {
  serverTimeIso: string;
  uptimeSeconds: number;
  nodeVersion: string;
  geminiTtsConfigured: boolean;
  ffmpegAvailable: boolean;
  welcomeVoicesCached: number;
  farewellVoicesCached: number;
  tourUrduSlidesCached: number;
  tourEnglishSlidesCached: number;
  totalTourSlides: number;
  businessUrduVideoReady: boolean;
  businessEnglishVideoReady: boolean;
  emailProviderStatus?: {
    brevoConfigured?: boolean;
    brevoSenderEmail?: string;
    smtpConfigured: boolean;
    resendConfigured: boolean;
    webhookConfigured: boolean;
    directMxEnabled?: boolean;
    activeProviderLabel: string;
    smtpHost?: string;
    smtpUser?: string;
    brevoApiKeySaved?: boolean;
    resendApiKeySaved?: boolean;
    smtpPassSaved?: boolean;
  };
}

export const DEFAULT_USER_PROFILE_TEMPLATES: Record<
  UserProfilePresetId,
  PredefinedUserProfileTemplate
> = {
  'personal-trial': {
    id: 'personal-trial',
    name: 'Personal Use Only (Free Lifetime Edition)',
    description:
      'Lifetime Personal Use Only edition: read unlimited pages across 330+ world languages & 372 Braille tables with all display modes unlocked (Braille Display Mode up to 32 cells, Embossing Display Mode, 6-Dot, ASCII & Print views). Export and emboss unlimited pages daily — condition: 1 page of your choice in one attempt (or unlimited pages when typed directly via 6-key Perkins input), with clean output and no forced footer line.',
    defaultDurationValue: 99,
    defaultDurationUnit: 'unlimited',
    features: {
      allowBrailleTranslation: true,
      allowFileImport: true,
      allowSaveExport: true,
      allowEmbossingDisplayMode: true,
      allowProofreadPdf: false,
      allowPefExport: false,
      allowHardwareEmbossing: true,
      allowCustomTables: false,
      allowMultiPageBatchExport: false,
      allowUnlimitedDisplayCells: false,
      allowBatchBookConversion: false,
      allowCloudAudioAndTour: true,
    },
    limits: {
      maxBrailleDisplayCells: 32,
      maxPagesPerDocument: 1,
      maxExportLinesPerPage: 28,
      maxExportCharsPerLine: 40,
      maxFileSizeMb: 15,
      maxExportsPerDay: 999999,
      maxEmbossPagesPerDay: 999999,
      enforcePersonalWatermark: false,
    },
  },
  'personal-free': {
    id: 'personal-free',
    name: 'Expanded Personal Use (Admin Upgraded)',
    description:
      'Administrator-upgraded personal edition with expanded multi-page limits, custom table support, and Sighted Proofread PDF.',
    defaultDurationValue: 1,
    defaultDurationUnit: 'months',
    features: {
      allowBrailleTranslation: true,
      allowFileImport: true,
      allowSaveExport: true,
      allowEmbossingDisplayMode: true,
      allowProofreadPdf: true,
      allowPefExport: false,
      allowHardwareEmbossing: true,
      allowCustomTables: true,
      allowMultiPageBatchExport: true,
      allowUnlimitedDisplayCells: true,
      allowBatchBookConversion: true,
      allowCloudAudioAndTour: true,
    },
    limits: {
      maxBrailleDisplayCells: 80,
      maxPagesPerDocument: 250,
      maxExportLinesPerPage: 32,
      maxExportCharsPerLine: 44,
      maxFileSizeMb: 50,
      maxExportsPerDay: 999999,
      maxEmbossPagesPerDay: 999999,
      enforcePersonalWatermark: false,
    },
  },
  'full-access': {
    id: 'full-access',
    name: 'Full Professional & Institutional License (Unlimited)',
    description:
      'Complete unrestricted access to 330+ world languages & all 372 Braille tables, Custom Braille Table Editor, all display modes, 260 hardware embossers, PEF XML production export, Sighted Proofread PDF, and unlimited multi-page book volume import, export, and embossing in a single attempt.',
    defaultDurationValue: 1,
    defaultDurationUnit: 'years',
    features: {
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
  },
  custom: {
    id: 'custom',
    name: 'Custom Administrator Profile (Timed Feature Grant)',
    description:
      'Individually customized feature permissions, numeric limits, and timed duration controlled from Admin Panel. Automatically reverts to Personal Use Only after the selected duration expires.',
    defaultDurationValue: 7,
    defaultDurationUnit: 'days',
    features: {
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
      maxBrailleDisplayCells: 80,
      maxPagesPerDocument: 500,
      maxExportLinesPerPage: 40,
      maxExportCharsPerLine: 50,
      maxFileSizeMb: 100,
      maxExportsPerDay: 999999,
      maxEmbossPagesPerDay: 999999,
      enforcePersonalWatermark: false,
    },
  },
};

export function isPersonalUseRestrictedUser(user?: RegisteredSBrailleUser | null): boolean {
  if (!user) return false;
  if (user.isMasterAccount || user.profileId === 'full-access') return false;
  if (user.features?.allowMultiPageBatchExport === true && (user.limits?.maxPagesPerDocument || 1) > 1) {
    return false;
  }
  return user.profileId === 'personal-trial' || (user.limits?.maxPagesPerDocument || 1) <= 1;
}

export function calculateExpirationIsoFromDuration(
  startIso: string,
  value: number,
  unit: AccessDurationUnit
): string | null {
  if (unit === 'unlimited') return null;
  const start = new Date(startIso);
  const safeVal = Math.max(1, Number(value) || 1);
  if (unit === 'minutes') {
    start.setMinutes(start.getMinutes() + safeVal);
  } else if (unit === 'hours') {
    start.setHours(start.getHours() + safeVal);
  } else if (unit === 'days') {
    start.setDate(start.getDate() + safeVal);
  } else if (unit === 'weeks') {
    start.setDate(start.getDate() + safeVal * 7);
  } else if (unit === 'months') {
    start.setMonth(start.getMonth() + safeVal);
  } else if (unit === 'years') {
    start.setFullYear(start.getFullYear() + safeVal);
  }
  return start.toISOString();
}

export function formatDurationSecondsHuman(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  if (sec < 60) return `${sec} sec`;
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hrs > 0) {
    return `${hrs} hr ${mins} min`;
  }
  return `${mins} min ${remSec} sec`;
}

export const DEFAULT_ADMIN_EMAIL_SETTINGS: AdminEmailSettings = {
  brevoApiKey: '',
  brevoSenderEmail: 'rjssz@live.com',
  smtpHost: '',
  smtpPort: 587,
  smtpSecure: false,
  smtpUser: '',
  smtpPass: '',
  smtpFrom: 'SBraille Official Licensing <rjssz@live.com>',
  resendApiKey: '',
  webhookUrl: '',
  enableDirectMxDelivery: true,
};

export const DEFAULT_ADMIN_SYSTEM_CONFIG: AdminSystemConfig = {
  requireWelcomeScreenGate: true,
  alertRecipientEmail: 'rjssz@live.com',
  emailSettings: DEFAULT_ADMIN_EMAIL_SETTINGS,
  profileTemplates: DEFAULT_USER_PROFILE_TEMPLATES,
  licensing: {
    enforcePersonalLimits: true,
    personalMaxPagesPerExport: 1,
    personalMaxFileSizeMb: 15,
    allowPersonalHardwareEmbossing: true,
    allowPersonalProofreadPdf: false,
    allowPersonalPefExport: false,
    personalExportFooterNotice: '',
    licenseSupportContact: 'rjssz@live.com',
  },
  brailleDefaults: {
    defaultTableId: 'ur-pk-g2',
    defaultEditorMode: 'braille',
    defaultDisplayMode: 'dots',
    allowUserTableCustomisation: true,
    allowExportUnknownCharAssignment: true,
  },
  hardwareDefaults: {
    defaultEmbosserId: 'index-fanfold-v5',
    defaultPaperPreset: '11.5x12',
    defaultLinesPerPage: 28,
    defaultCharsPerLine: 34,
    defaultTopMargin: 1,
    defaultLeftBindingMargin: 7,
    enableWebUsbEmbossing: true,
    enableWebSerialEmbossing: true,
    enableNetwork9100Embossing: true,
  },
  audioAndBroadcast: {
    welcomeAnnouncementDefaultOn: true,
    exitFarewellAnnouncementEnabled: true,
    broadcastBannerEnabled: false,
    broadcastBannerTitle: 'SBraille Official Update Notice',
    broadcastBannerMessage: '',
    broadcastBannerTone: 'emerald',
  },
  globalCustomRules: [],
  licenses: [],
  releaseInfo: {
    version: '1.4',
    buildId: `1.4-${new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)}`,
    updatedAt: new Date().toISOString(),
    releaseNotes:
      'Turn any JPG or PNG into a raised-dot tactile graphic right inside your document (with vector SVG export for swell paper and Tiger embossers). Page margins now follow Duxbury Braille Translator standards so left binding margins never cut into your characters per line, and the Updates page now shares every new feature, improvement, and fix in plain, friendly language.',
  },
  securityPolicy: {
    sessionTimeoutMinutes: 240,
    maxFailedAttemptsBeforeLockout: 5,
    lockoutDurationMinutes: 10,
  },
};
