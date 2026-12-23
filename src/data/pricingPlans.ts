import type { InstitutionalLicensePlan } from '../types/adminConfig';

export const SBRAILLE_WEBSITE_DISPLAY = 'sbraille.github.io';
export const SHAHID_WHATSAPP_RAW = '923005155202';
export const SHAHID_WHATSAPP_DISPLAY = '+92 300 5155202';
export const SHAHID_WHATSAPP_COMPACT = '+923005155202';
export const SHAHID_EMAIL = 'rjssz@live.com';

export type PaidPlanId =
  | 'personal-pro'
  | 'ngo-plan'
  | 'commercial-market'
  | 'pay-as-you-go'
  | 'international-quote'
  | 'trial-1-day';

export interface AnnualProPlanItem {
  id: 'personal-pro' | 'ngo-plan' | 'commercial-market';
  name: string;
  shortName: string;
  subtitle: string;
  annualPricePkr: number;
  annualPriceDisplay: string;
  extraSeatPricePkr: number;
  extraSeatPriceDisplay: string;
  renewalPricePkr: number;
  renewalPriceDisplay: string;
  audience: string;
  recommended?: boolean;
  defaultAdminAccountType: string;
  defaultAdminLicensePlan: InstitutionalLicensePlan;
  defaultSeats: number;
  highlights: string[];
}

export interface BookConversionRateItem {
  id: 'word-screen-reader' | 'brf-file' | 'dbt-file';
  serviceName: string;
  rateDisplay: string;
  unitLabel: string;
  pricePkr: number;
  description: string;
}

export const ANNUAL_PRO_PLANS: AnnualProPlanItem[] = [
  {
    id: 'personal-pro',
    name: 'Personal Pro Plan',
    shortName: 'Personal Pro',
    subtitle: 'For individual educators, transcribers & independent creators',
    annualPricePkr: 50000,
    annualPriceDisplay: 'PKR 50,000',
    extraSeatPricePkr: 25000,
    extraSeatPriceDisplay: 'PKR 25,000',
    renewalPricePkr: 25000,
    renewalPriceDisplay: 'PKR 25,000 / year',
    audience: 'Ideal for individual educators, transcribers, and independent creators.',
    defaultAdminAccountType: 'Individual / Personal',
    defaultAdminLicensePlan: 'Personal Pro Plan (PKR 50,000/yr)',
    defaultSeats: 1,
    highlights: [
      'Unlimited multi-page book conversion, export (.brf, .dbt, .pef) & direct hardware embossing',
      'Full Custom Braille Table Editor & Sighted Proofreading PDFs',
      'Add extra seats anytime at 50% off (PKR 25,000 per additional seat)',
      'Annual renewal at 50% off initial activation (PKR 25,000 / year)',
    ],
  },
  {
    id: 'ngo-plan',
    name: 'NGO Plan',
    shortName: 'NGO Plan (Organizations for the Blind)',
    subtitle: 'For organizations working for the blind, special education schools & foundations',
    annualPricePkr: 100000,
    annualPriceDisplay: 'PKR 100,000',
    extraSeatPricePkr: 50000,
    extraSeatPriceDisplay: 'PKR 50,000',
    renewalPricePkr: 50000,
    renewalPriceDisplay: 'PKR 50,000 / year',
    audience: 'Tailored for non-profits, special education schools, and welfare foundations.',
    recommended: true,
    defaultAdminAccountType: 'NGO / Rehabilitation Center',
    defaultAdminLicensePlan: 'NGO Plan — Organizations for the Blind (PKR 100,000/yr)',
    defaultSeats: 2,
    highlights: [
      'Everything in Personal Pro built for teams serving blind students and communities',
      'Expand your team easily with additional seats at 50% off (PKR 50,000 per extra seat)',
      'Annual renewal at 50% off initial activation (PKR 50,000 / year)',
      'Dedicated institutional onboarding & direct WhatsApp support from Shahid',
    ],
  },
  {
    id: 'commercial-market',
    name: 'Commercial Market Plan',
    shortName: 'Commercial Market',
    subtitle: 'For publishers, Braille printing presses & corporate accessibility teams',
    annualPricePkr: 150000,
    annualPriceDisplay: 'PKR 150,000',
    extraSeatPricePkr: 75000,
    extraSeatPriceDisplay: 'PKR 75,000',
    renewalPricePkr: 75000,
    renewalPriceDisplay: 'PKR 75,000 / year',
    audience: 'Built for publishers, printing presses, and corporate accessibility teams.',
    defaultAdminAccountType: 'Braille Press / Organization',
    defaultAdminLicensePlan: 'Commercial Market Plan (PKR 150,000/yr)',
    defaultSeats: 3,
    highlights: [
      'High-volume Braille production across 330+ languages, 372 tables & 260 embossers',
      'Scale up anytime with extra seats at 50% off (PKR 75,000 per additional seat)',
      'Annual renewal at 50% off initial activation (PKR 75,000 / year)',
      'Priority production support for commercial presses & publishing workflows',
    ],
  },
];

export const ANNUAL_PRO_BENEFITS = [
  {
    title: 'Grow Without Breaking the Budget',
    description:
      "Every additional seat on any plan is offered at 50% of the main plan's price.",
  },
  {
    title: 'Easy, Affordable Renewals',
    description:
      'Stay connected year after year—all plan renewals are offered at 50% of the initial activation charges.',
  },
];

export const PAY_AS_YOU_GO_RATES: BookConversionRateItem[] = [
  {
    id: 'word-screen-reader',
    serviceName: 'PDF to Screen-Reader Word Document',
    rateDisplay: 'Rs. 10',
    unitLabel: 'per PDF page',
    pricePkr: 10,
    description: 'Cleanly formatted Microsoft Word document ready for screen readers.',
  },
  {
    id: 'brf-file',
    serviceName: 'Braille-Ready (.brf) File',
    rateDisplay: 'Rs. 20',
    unitLabel: 'per page',
    pricePkr: 20,
    description: 'Standard ready-to-use .brf Braille file formatted for displays and embossers.',
  },
  {
    id: 'dbt-file',
    serviceName: 'SBraille Emboss-Ready (.dbt) File',
    rateDisplay: 'Rs. 20',
    unitLabel: 'per Braille page',
    pricePkr: 20,
    description: 'Production-ready (.dbt) Braille file formatted to SBraille standards for direct embossing.',
  },
];

export const PAY_AS_YOU_GO_NOTES = [
  {
    label: 'Advance payment',
    detail: 'All payments are required in advance before conversion begins.',
  },
  {
    label: 'Proofreading',
    detail: 'You are responsible for proofreading the Word document before Braille production begins.',
  },
  {
    label: 'Turnaround',
    detail: 'Files are ready for embossing in less than 3 days (physical embossing is not included).',
  },
];

export const PRO_PLAN_ACTIVATION_STEPS = [
  {
    step: '01',
    title: 'WhatsApp Your Username & Plan',
    detail:
      'Message the SBraille Team on WhatsApp (+92 300 5155202) with your SBraille username and the Pro Plan you would like to buy.',
  },
  {
    step: '02',
    title: 'Receive Payment Account Details',
    detail:
      'Our team will reply with the official payment account details and confirm your total (including any 50%-off extra seats).',
  },
  {
    step: '03',
    title: 'Make Payment & Send Receipt',
    detail:
      'Complete your transfer and share a clear photo or screenshot of your payment receipt on WhatsApp.',
  },
  {
    step: '04',
    title: 'Approved by the SBraille Team',
    detail:
      'Once your payment is confirmed, your Pro Plan will be approved and activated on your account by the SBraille Team.',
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
  return `PKR ${Math.round(amount).toLocaleString('en-US')}`;
}

export function calculateAnnualPlanPricing(
  planId: AnnualProPlanItem['id'],
  totalSeats: number
): {
  plan: AnnualProPlanItem;
  totalSeats: number;
  extraSeats: number;
  firstYearTotalPkr: number;
  renewalTotalPkr: number;
} {
  const plan = ANNUAL_PRO_PLANS.find((p) => p.id === planId) || ANNUAL_PRO_PLANS[0];
  const safeSeats = Math.max(1, Math.min(200, Math.floor(totalSeats) || 1));
  const extraSeats = Math.max(0, safeSeats - 1);
  const firstYearTotalPkr = plan.annualPricePkr + extraSeats * plan.extraSeatPricePkr;
  const renewalTotalPkr = Math.round(firstYearTotalPkr * 0.5);
  return {
    plan,
    totalSeats: safeSeats,
    extraSeats,
    firstYearTotalPkr,
    renewalTotalPkr,
  };
}

export function buildPlanWhatsappUrl(message: string): string {
  return `https://wa.me/${SHAHID_WHATSAPP_RAW}?text=${encodeURIComponent(message)}`;
}

export function getPlanDisplayLabelById(planId: PaidPlanId): string {
  switch (planId) {
    case 'personal-pro':
      return 'Personal Pro Plan — PKR 50,000 / year';
    case 'ngo-plan':
      return 'NGO Plan (Organizations for the Blind) — PKR 100,000 / year';
    case 'commercial-market':
      return 'Commercial Market Plan — PKR 150,000 / year';
    case 'pay-as-you-go':
      return 'Pay-As-You-Go Book Conversion (From Rs. 10/page)';
    case 'international-quote':
      return 'International Customer — Custom Quote';
    case 'trial-1-day':
    default:
      return 'Complimentary 1-Day Full Pro Trial';
  }
}

export function buildShareablePricingSummaryText(): string {
  return [
    'Making Braille Simpler, Faster, and More Accessible for Everyone — SBraille (sbraille.github.io)',
    '',
    '1) Annual Pro Plans (Pakistan — Unlimited & Heavy Usage):',
    '• Personal Pro Plan: PKR 50,000 / year (Extra seat: PKR 25,000 — 50% off)',
    '• NGO Plan (Organizations Working for the Blind): PKR 100,000 / year (Extra seat: PKR 50,000 — 50% off)',
    '• Commercial Market Plan: PKR 150,000 / year (Extra seat: PKR 75,000 — 50% off)',
    '• All renewals are 50% of initial activation charges. Terms and conditions apply.',
    '• How to Activate a Pro Plan: WhatsApp your SBraille username and chosen plan to +923005155202 → receive our payment account details → make your payment and send the receipt → your Pro Plan will be approved and activated by the SBraille Team.',
    '',
    '2) Book Conversion Charges (Pay-As-You-Go — Few Books Only, Nursery to Matric):',
    '• PDF to Screen-Reader Word Document: Rs. 10 per PDF page',
    '• Braille-Ready (.brf) File: Rs. 20 per page',
    '• SBraille Emboss-Ready (.dbt) File: Rs. 20 per Braille page',
    '• Advance payment required | You proofread the Word file before Braille production | Ready in < 3 days (physical embossing not included).',
    '• For college, university, custom books, or International Pro Plan quotes: WhatsApp Shahid at +923005155202.',
  ].join('\n');
}
