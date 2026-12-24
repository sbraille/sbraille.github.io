export interface CountryCodeOption {
  code: string;
  label: string;
  country: string;
}

export const COUNTRY_CODES: CountryCodeOption[] = [
  { code: '+92', label: 'Pakistan (+92)', country: 'Pakistan' },
  { code: '+1', label: 'USA / Canada (+1)', country: 'United States' },
  { code: '+44', label: 'United Kingdom (+44)', country: 'United Kingdom' },
  { code: '+971', label: 'UAE (+971)', country: 'United Arab Emirates' },
  { code: '+966', label: 'Saudi Arabia (+966)', country: 'Saudi Arabia' },
  { code: '+91', label: 'India (+91)', country: 'India' },
  { code: '+880', label: 'Bangladesh (+880)', country: 'Bangladesh' },
  { code: '+90', label: 'Turkey (+90)', country: 'Turkey' },
  { code: '+60', label: 'Malaysia (+60)', country: 'Malaysia' },
  { code: '+61', label: 'Australia (+61)', country: 'Australia' },
  { code: '+49', label: 'Germany (+49)', country: 'Germany' },
  { code: '+33', label: 'France (+33)', country: 'France' },
  { code: '+20', label: 'Egypt (+20)', country: 'Egypt' },
  { code: '+27', label: 'South Africa (+27)', country: 'South Africa' },
  { code: '+974', label: 'Qatar (+974)', country: 'Qatar' },
  { code: '+968', label: 'Oman (+968)', country: 'Oman' },
  { code: '+965', label: 'Kuwait (+965)', country: 'Kuwait' },
  { code: '+973', label: 'Bahrain (+973)', country: 'Bahrain' },
  { code: '+98', label: 'Iran (+98)', country: 'Iran' },
  { code: '+93', label: 'Afghanistan (+93)', country: 'Afghanistan' },
  { code: '+65', label: 'Singapore (+65)', country: 'Singapore' },
  { code: '+81', label: 'Japan (+81)', country: 'Japan' },
  { code: '+86', label: 'China (+86)', country: 'China' },
];

export const COMMON_COUNTRIES: string[] = [
  'Pakistan',
  'United States',
  'United Kingdom',
  'Canada',
  'United Arab Emirates',
  'Saudi Arabia',
  'India',
  'Bangladesh',
  'Australia',
  'Germany',
  'France',
  'Turkey',
  'Malaysia',
  'Egypt',
  'South Africa',
  'Qatar',
  'Oman',
  'Kuwait',
  'Bahrain',
  'Afghanistan',
  'Iran',
  'Singapore',
  'Japan',
  'China',
  'Other',
];

export const GENDER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Select gender (optional)' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

export const ACCOUNT_TYPES: string[] = [
  'Individual / Student',
  'Teacher / Educator',
  'Braille Transcriber',
  'School / Special Institute',
  'NGO / Organization for the Blind',
  'University / College',
  'Braille Press / Publisher',
  'Bank / Enterprise',
];

export interface PendingSignupProfile {
  fullName?: string;
  username?: string;
  countryCode?: string;
  whatsappNumber?: string;
  whatsapp?: string;
  gender?: string;
  dateOfBirth?: string;
  city?: string;
  country?: string;
  cityCountry?: string;
  accountType?: string;
  organizationName?: string;
  email?: string;
  savedAt?: string;
}

export const PENDING_SIGNUP_PROFILE_KEY = 'sbraille_pending_signup_profile_v1';

export function savePendingSignupProfile(profile: PendingSignupProfile): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      PENDING_SIGNUP_PROFILE_KEY,
      JSON.stringify({
        ...profile,
        savedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function readPendingSignupProfile(expectedEmail?: string | null): PendingSignupProfile | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PENDING_SIGNUP_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingSignupProfile;
    if (!parsed || typeof parsed !== 'object') return null;
    if (expectedEmail && parsed.email) {
      if (parsed.email.trim().toLowerCase() !== expectedEmail.trim().toLowerCase()) {
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingSignupProfile(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(PENDING_SIGNUP_PROFILE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function splitCityCountry(cityCountry?: string | null): { city: string; country: string } {
  const raw = (cityCountry || '').trim();
  if (!raw) return { city: '', country: '' };
  const idx = raw.lastIndexOf(',');
  if (idx === -1) return { city: raw, country: '' };
  return {
    city: raw.slice(0, idx).trim(),
    country: raw.slice(idx + 1).trim(),
  };
}

export function formatDateOfBirthDisplay(dob?: string | null): string {
  const raw = (dob || '').trim();
  if (!raw) return 'Not specified';
  const d = new Date(raw.includes('T') ? raw : `${raw}T00:00:00`);
  if (!Number.isFinite(d.getTime())) return raw;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function getInitials(name?: string | null, fallback = 'SB'): string {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
