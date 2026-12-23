import { RegisteredSBrailleUser } from '../types/adminConfig';
import { SHAHID_WHATSAPP_RAW } from '../data/pricingPlans';

export type OneDayTrialStatus = 'eligible' | 'active' | 'used' | 'not-applicable';

export interface ClaimOneDayTrialResult {
  ok: boolean;
  alreadyClaimed?: boolean;
  user?: RegisteredSBrailleUser;
  expiresAt?: string;
  whatsappUrl?: string;
  message?: string;
  error?: string;
}

export function isOneDayTrialActive(user?: RegisteredSBrailleUser | null): boolean {
  if (!user || !user.oneDayTrialClaimed) return false;
  if (user.profileId !== 'full-access') return false;
  const expiryIso = user.accessExpiresAt || user.oneDayTrialExpiresAt;
  if (!expiryIso) return false;
  const expMs = new Date(expiryIso).getTime();
  return Number.isFinite(expMs) && expMs > Date.now();
}

export function getOneDayTrialStatus(user?: RegisteredSBrailleUser | null): OneDayTrialStatus {
  if (!user) return 'not-applicable';
  if (user.isMasterAccount) return 'not-applicable';
  if (isOneDayTrialActive(user)) return 'active';
  if (user.oneDayTrialClaimed || Boolean(user.oneDayTrialClaimedAt)) return 'used';
  if (user.profileId !== 'personal-trial') return 'not-applicable';
  if (user.emailVerified === false) return 'not-applicable';
  return 'eligible';
}

export function buildOneDayTrialWhatsappUrl(user?: {
  fullName?: string;
  username?: string;
  email?: string;
  expiresAt?: string | null;
} | null, activated = false): string {
  const identity = user?.fullName || user?.username || user?.email || 'my SBraille account';
  const usernameTag = user?.username ? ` (@${user.username})` : '';
  const expiryText =
    user?.expiresAt && Number.isFinite(new Date(user.expiresAt).getTime())
      ? ` (active until ${new Date(user.expiresAt).toLocaleString()})`
      : '';
  const message = activated
    ? `Assalam-o-Alaikum Shahid Sohail Zafar! I have just activated my one-time 1-Day Full Pro Trial on SBraille v1.0 for ${identity}${usernameTag}${expiryText}. Thank you for letting me try SBraille with its full potential!`
    : `Assalam-o-Alaikum Shahid Sohail Zafar! I would like to activate my one-time 1-Day Full Pro Trial on SBraille v1.0 for ${identity}${usernameTag}. Thank you!`;
  return `https://wa.me/${SHAHID_WHATSAPP_RAW}?text=${encodeURIComponent(message)}`;
}

export async function claimOneDayWhatsappTrial(
  userToken: string
): Promise<ClaimOneDayTrialResult> {
  const cleanToken = (userToken || '').trim();
  if (!cleanToken) {
    return {
      ok: false,
      error: 'Please sign in to your verified SBraille account first to start your 1-day Pro trial.',
    };
  }
  try {
    const res = await fetch('/api/user/claim-one-day-trial', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userToken: cleanToken }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        alreadyClaimed: Boolean(data.alreadyClaimed),
        user: data.user as RegisteredSBrailleUser | undefined,
        error:
          data.error ||
          'We could not activate your 1-day Pro trial right now. Please try again in a moment.',
      };
    }
    return {
      ok: true,
      alreadyClaimed: Boolean(data.alreadyClaimed),
      user: data.user as RegisteredSBrailleUser | undefined,
      expiresAt: typeof data.expiresAt === 'string' ? data.expiresAt : undefined,
      whatsappUrl: typeof data.whatsappUrl === 'string' ? data.whatsappUrl : undefined,
      message: typeof data.message === 'string' ? data.message : undefined,
    };
  } catch {
    return {
      ok: false,
      error: 'Unable to reach the SBraille server right now. Please check your internet connection and try again.',
    };
  }
}
