import type { InstitutionalLicensePlan } from '../types/adminConfig';

export const SHAHID_WHATSAPP_RAW = '923005155202';
export const SHAHID_WHATSAPP_DISPLAY = '+92 300 5155202';
export const SHAHID_WHATSAPP_COMPACT = '+923005155202';
export const SBRAILLE_WEBSITE_DISPLAY = 'sbraille.github.io';

export type PaidPlanId =
  | 'trial-1-day'
  | 'personal-pro'
  | 'ngo-plan'
  | 'commercial-market'
  | 'pay-as-you-go'
  | 'international-quote';

export interface AnnualProPlanItem {
  id: 'personal-pro' | 'ngo-plan' | 'commercial-market';
  name: string;
  subtitle: string;
  licensePlanValue: InstitutionalLicensePlan;
  defaultAdminLicensePlan: InstitutionalLicensePlan;
  defaultAdminAccountType: string;
  defaultSeats: number;
  audience: string;
  annualPricePkr: number;
  annualPriceDisplay: string;
  extraSeatPricePkr: number;
  extraSeatPriceDisplay: string;
  renewalPricePkr: number;
  renewalPriceDisplay: string;
  recommended?: boolean;
  highlights: string[];
}

export const ANNUAL_PRO_PLANS: AnnualProPlanItem[] = [
  {
    id: 'personal-pro',
    name: 'Personal Pro Plan',
    subtitle: 'Educators, transcribers & creators',
    licensePlanValue: 'Personal Pro Plan (PKR 50,000/yr)',
    defaultAdminLicensePlan: 'Personal Pro Plan (PKR 50,000/yr)',
    defaultAdminAccountType: 'Braille Transcriber',
    defaultSeats: 1,
    audience: 'For individual transcribers, educators, students, and creators needing unlimited daily Braille production.',
    annualPricePkr: 50000,
    annualPriceDisplay: 'PKR 50,000',
    extraSeatPricePkr: 25000,
    extraSeatPriceDisplay: 'PKR 25,000',
    renewalPricePkr: 25000,
    renewalPriceDisplay: 'PKR 25,000/yr',
    highlights: [
      'Unlimited PDF, Word (.doc/.docx), RTF, TXT & BRF/DBT imports and exports',
      'All 372 Braille tables across 331 world languages including Urdu Pakistan G1/G2',
      'Direct embossing across 260 embosser profiles & 73 Braille displays',
      'Offline Windows, macOS, Linux, Android & Web access with priority WhatsApp support',
      'Extra seats and annual renewals always at 50% off',
    ],
  },
  {
    id: 'ngo-plan',
    name: 'NGO Plan (Organizations for the Blind)',
    subtitle: 'Non-profits, special schools & foundations',
    licensePlanValue: 'NGO Plan — Organizations for the Blind (PKR 100,000/yr)',
    defaultAdminLicensePlan: 'NGO Plan — Organizations for the Blind (PKR 100,000/yr)',
    defaultAdminAccountType: 'NGO / Organization for the Blind',
    defaultSeats: 2,
    audience: 'Purpose-built for non-profits, special schools, welfare trusts, and blind foundations.',
    annualPricePkr: 100000,
    annualPriceDisplay: 'PKR 100,000',
    extraSeatPricePkr: 50000,
    extraSeatPriceDisplay: 'PKR 50,000',
    renewalPricePkr: 50000,
    renewalPriceDisplay: 'PKR 50,000/yr',
    recommended: true,
    highlights: [
      'Everything in Personal Pro with full multi-page textbook & curriculum conversion',
      'Built-in tactile graphics studio (JPG/PNG to tactile Braille & SVG swell-paper)',
      'Custom institutional Braille rules & shared organization proofreading workflow',
      'Team onboarding & direct support from Shahid Sohail Zafar',
      'Extra seats and annual renewals at 50% off',
    ],
  },
  {
    id: 'commercial-market',
    name: 'Commercial Market Plan',
    subtitle: 'Presses, publishers, universities & enterprises',
    licensePlanValue: 'Commercial Market Plan (PKR 150,000/yr)',
    defaultAdminLicensePlan: 'Commercial Market Plan (PKR 150,000/yr)',
    defaultAdminAccountType: 'Braille Press / Publisher',
    defaultSeats: 3,
    audience: 'Designed for Braille printing presses, publishers, universities, banks, and commercial agencies.',
    annualPricePkr: 150000,
    annualPriceDisplay: 'PKR 150,000',
    extraSeatPricePkr: 75000,
    extraSeatPriceDisplay: 'PKR 75,000',
    renewalPricePkr: 75000,
    renewalPriceDisplay: 'PKR 75,000/yr',
    highlights: [
      'Full commercial licensing for high-volume book production & printing presses',
      'Complete embosser protocol control, manual duplex & serial framing (8N1/7E1/etc.)',
      'Priority Urdu, Arabic, English UEB, math & music table updates',
      'Dedicated commercial support channel via WhatsApp and email',
      'Extra seats and annual renewals at 50% off',
    ],
  },
];

export interface PayAsYouGoRateItem {
  id: string;
  serviceName: string;
  ratePkr: number;
  rateDisplay: string;
  unitLabel: string;
  description: string;
}

export const PAY_AS_YOU_GO_RATES: PayAsYouGoRateItem[] = [
  {
    id: 'word-conversion',
    serviceName: 'PDF to Editable Word (.docx)',
    ratePkr: 10,
    rateDisplay: 'Rs. 10',
    unitLabel: '/ PDF page',
    description: 'Clean, proofread, properly structured editable Word file ready for screen readers and Braille translation.',
  },
  {
    id: 'brf-conversion',
    serviceName: 'Formatted Braille (.brf)',
    ratePkr: 20,
    rateDisplay: 'Rs. 20',
    unitLabel: '/ page',
    description: 'Ready-to-emboss Braille formatted file tailored to your paper size, cells per line, and language grade.',
  },
  {
    id: 'dbt-conversion',
    serviceName: 'Duxbury Braille (.dbt)',
    ratePkr: 20,
    rateDisplay: 'Rs. 20',
    unitLabel: '/ Braille page',
    description: 'Duxbury-compatible .dbt Braille file structured for effortless review, editing, and press embossing.',
  },
];

export const PAY_AS_YOU_GO_NOTES: Array<{ label: string; detail: string }> = [
  {
    label: 'Covered Material',
    detail: 'Nursery to Matric textbooks, key notes, and standard school materials.',
  },
  {
    label: 'Turnaround Time',
    detail: 'Most books are delivered ready to emboss in less than 3 days.',
  },
  {
    label: 'College & Custom Books',
    detail: 'University texts, mathematics, science diagrams, or rare languages receive a fair custom quote.',
  },
];

export const PRO_PLAN_ACTIVATION_STEPS: Array<{ step: number; title: string; detail: string }> = [
  {
    step: 1,
    title: 'Choose Your Plan',
    detail: 'Pick Personal Pro, NGO Plan, or Commercial Market — plus any extra team seats at 50% off.',
  },
  {
    step: 2,
    title: 'Message on WhatsApp',
    detail: 'Share your SBraille username and chosen plan with Shahid on WhatsApp to receive payment details.',
  },
  {
    step: 3,
    title: 'Complete Payment',
    detail: 'Transfer securely via bank or mobile wallet and share a screenshot of your receipt.',
  },
  {
    step: 4,
    title: 'Instant Activation',
    detail: 'The SBraille Team verifies your payment and unlocks your Pro account with a confirmation email.',
  },
];

export const ANNUAL_PRO_BENEFITS: Array<{ title: string; description: string }> = [
  {
    title: 'Unlimited Conversion & Embossing',
    description: 'Convert entire textbooks, exams, and reference volumes without per-page limits or surprise charges.',
  },
  {
    title: '50% Off Extra Seats & Renewals',
    description: 'Grow your school or press affordably — every additional seat and every yearly renewal is half price.',
  },
  {
    title: 'Offline-First Multi-Platform Workspace',
    description: 'Work reliably on Windows, macOS, Linux, Android, and Web — even when internet connectivity drops.',
  },
  {
    title: 'Built with Blind Users & Transcribers',
    description: 'Engineered from day one for JAWS, NVDA, Narrator, TalkBack, VoiceOver, and refreshable Braille displays.',
  },
];

export const ALL_OFFICIAL_LICENSE_PLANS: InstitutionalLicensePlan[] = [
  'Personal Pro Plan (PKR 50,000/yr)',
  'NGO Plan — Organizations for the Blind (PKR 100,000/yr)',
  'Commercial Market Plan (PKR 150,000/yr)',
  'Pay-As-You-Go Book Conversion',
  'International Custom Quote',
  'School / Institute',
  'University / College',
  'Bank / Enterprise',
  'Braille Press',
];

export function formatPkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

export function calculateAnnualPlanPricing(
  planId: AnnualProPlanItem['id'],
  seats = 1
): {
  totalSeats: number;
  extraSeats: number;
  basePricePkr: number;
  extraSeatPricePkr: number;
  firstYearTotalPkr: number;
  renewalTotalPkr: number;
} {
  const plan = ANNUAL_PRO_PLANS.find((p) => p.id === planId) || ANNUAL_PRO_PLANS[0];
  const totalSeats = Math.max(1, Math.min(50, Math.floor(Number(seats) || 1)));
  const extraSeats = Math.max(0, totalSeats - 1);
  const firstYearTotalPkr = plan.annualPricePkr + extraSeats * plan.extraSeatPricePkr;
  const renewalTotalPkr = totalSeats * plan.renewalPricePkr;
  return {
    totalSeats,
    extraSeats,
    basePricePkr: plan.annualPricePkr,
    extraSeatPricePkr: plan.extraSeatPricePkr,
    firstYearTotalPkr,
    renewalTotalPkr,
  };
}

export function buildPlanWhatsappUrl(message: string): string {
  return `https://wa.me/${SHAHID_WHATSAPP_RAW}?text=${encodeURIComponent(message)}`;
}

export function getPlanDisplayLabelById(planId: PaidPlanId): string {
  switch (planId) {
    case 'trial-1-day':
      return '1-Day Full Pro Trial';
    case 'personal-pro':
      return 'Personal Pro Plan (PKR 50,000/yr)';
    case 'ngo-plan':
      return 'NGO Plan — Organizations for the Blind (PKR 100,000/yr)';
    case 'commercial-market':
      return 'Commercial Market Plan (PKR 150,000/yr)';
    case 'pay-as-you-go':
      return 'Pay-As-You-Go Book Conversion';
    case 'international-quote':
      return 'International Custom Quote';
    default:
      return 'Personal Pro Plan (PKR 50,000/yr)';
  }
}

export function buildShareablePricingSummaryText(): string {
  return [
    'SBraille v1.0 Official Pricing (Pakistan - PKR)',
    `Website: https://${SBRAILLE_WEBSITE_DISPLAY}/`,
    `WhatsApp: ${SHAHID_WHATSAPP_DISPLAY}`,
    '',
    'Annual Pro Plans (50% off extra seats & yearly renewals):',
    '- Personal Pro Plan: PKR 50,000/year (extra seat / renewal: PKR 25,000)',
    '- NGO Plan (Organizations for the Blind): PKR 100,000/year (extra seat / renewal: PKR 50,000)',
    '- Commercial Market Plan: PKR 150,000/year (extra seat / renewal: PKR 75,000)',
    '',
    'Pay-As-You-Go Book Conversion (Nursery to Matric):',
    '- PDF to Editable Word (.docx): Rs. 10 / PDF page',
    '- Formatted Braille (.brf): Rs. 20 / page',
    '- Duxbury Braille (.dbt): Rs. 20 / Braille page',
    '',
    'International Customers: Message Shahid on WhatsApp for a custom quote in your currency.',
  ].join('\n');
}
