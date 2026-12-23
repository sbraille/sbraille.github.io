import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  MessageSquare,
  Sparkles,
  BookOpen,
  Users,
  Clock,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import {
  ANNUAL_PRO_BENEFITS,
  ANNUAL_PRO_PLANS,
  AnnualProPlanItem,
  PAY_AS_YOU_GO_NOTES,
  PAY_AS_YOU_GO_RATES,
  PRO_PLAN_ACTIVATION_STEPS,
  PaidPlanId,
  SBRAILLE_WEBSITE_DISPLAY,
  SHAHID_WHATSAPP_COMPACT,
  SHAHID_WHATSAPP_DISPLAY,
  buildPlanWhatsappUrl,
  calculateAnnualPlanPricing,
  formatPkr,
} from '../data/pricingPlans';

interface PricingPlansShowcaseProps {
  /** 'welcome' for logged-out welcome screen, 'upgrade' for signed-in Pro Upgrade tab */
  variant: 'welcome' | 'upgrade';
  /** Currently selected plan ID when in interactive 'upgrade' mode */
  selectedPlanId?: PaidPlanId;
  /** Total seats selected in 'upgrade' mode */
  totalSeats?: number;
  /** Called when user picks a plan in interactive 'upgrade' mode */
  onSelectPlan?: (planId: PaidPlanId, seats?: number) => void;
  /** Called when user changes total seats in 'upgrade' mode */
  onChangeSeats?: (seats: number) => void;
  /** Optional signed-in user context for pre-filled WhatsApp quotes */
  userContext?: {
    fullName: string;
    username?: string;
    email: string;
  };
  /** Optional handler on welcome screen to jump straight to Sign Up tab */
  onStartFreeAccount?: () => void;
}

export const PricingPlansShowcase: React.FC<PricingPlansShowcaseProps> = ({
  variant,
  selectedPlanId,
  totalSeats = 1,
  onSelectPlan,
  onChangeSeats,
  userContext,
  onStartFreeAccount,
}) => {
  const [activeCategory, setActiveCategory] = useState<'annual-pro' | 'pay-as-you-go'>(() =>
    selectedPlanId === 'pay-as-you-go' ? 'pay-as-you-go' : 'annual-pro'
  );
  const [localCalcPlanId, setLocalCalcPlanId] = useState<AnnualProPlanItem['id']>('personal-pro');
  const [localSeats, setLocalSeats] = useState<number>(totalSeats || 1);

  const effectiveSeats = variant === 'upgrade' ? totalSeats : localSeats;
  const effectiveCalcPlanId: AnnualProPlanItem['id'] =
    selectedPlanId === 'personal-pro' ||
    selectedPlanId === 'ngo-plan' ||
    selectedPlanId === 'commercial-market'
      ? selectedPlanId
      : localCalcPlanId;

  const estimate = calculateAnnualPlanPricing(effectiveCalcPlanId, effectiveSeats);

  const handleSeatsUpdate = (nextSeats: number) => {
    const clamped = Math.max(1, Math.min(50, nextSeats));
    if (variant === 'upgrade' && onChangeSeats) {
      onChangeSeats(clamped);
    } else {
      setLocalSeats(clamped);
    }
  };

  const buildUserSignature = () => {
    if (!userContext) {
      return ' My SBraille username is: [write your username here]. Please share the payment account details so I can send my receipt.';
    }
    return ` My SBraille username is @${userContext.username || 'user'} (${userContext.fullName}, ${userContext.email}). Please share the payment account details so I can complete payment and send my receipt.`;
  };

  return (
    <section
      aria-label="SBraille Paid Pro Plans and Book Conversion Pricing"
      className="p-5 sm:p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-6"
    >
      {/* Editorial Header + Two-Category Plan Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Official Pricing for Pakistan (PKR) · {SBRAILLE_WEBSITE_DISPLAY}
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
            Making Braille Simpler, Faster, and More Accessible for Everyone
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Whether you are creating learning materials for a single student or publishing Braille content across an entire organization, SBraille helps you get the job done smoothly and accurately. Choose an <strong className="text-white">Annual Pro Plan</strong> for heavy unlimited work, or <strong className="text-white">Pay-As-You-Go Book Conversion</strong> if you only need a few books converted.
          </p>
        </div>

        {/* Clean 2-Category Segmented Toggle */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-slate-900 border border-slate-800 shrink-0"
          role="tablist"
          aria-label="Choose pricing category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'annual-pro'}
            onClick={() => setActiveCategory('annual-pro')}
            className={`px-3.5 py-2.5 rounded-lg text-left transition cursor-pointer ${
              activeCategory === 'annual-pro'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
            }`}
          >
            <div className="text-xs font-extrabold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Annual Pro Plans</span>
            </div>
            <div
              className={`text-[11px] mt-0.5 ${
                activeCategory === 'annual-pro' ? 'text-slate-900 font-semibold' : 'text-slate-400'
              }`}
            >
              Heavy &amp; unlimited usage
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'pay-as-you-go'}
            onClick={() => setActiveCategory('pay-as-you-go')}
            className={`px-3.5 py-2.5 rounded-lg text-left transition cursor-pointer ${
              activeCategory === 'pay-as-you-go'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
            }`}
          >
            <div className="text-xs font-extrabold flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Book Conversion (Pay-As-You-Go)</span>
            </div>
            <div
              className={`text-[11px] mt-0.5 ${
                activeCategory === 'pay-as-you-go' ? 'text-slate-900 font-semibold' : 'text-slate-400'
              }`}
            >
              Just a few books · per page
            </div>
          </button>
        </div>
      </div>

      {/* CATEGORY 1: ANNUAL PRO PLANS (HEAVY / UNLIMITED USAGE) */}
      {activeCategory === 'annual-pro' && (
        <div className="space-y-5" role="tabpanel" aria-label="Annual Pro Plans">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {ANNUAL_PRO_PLANS.map((plan) => {
              const isSelected = variant === 'upgrade' && selectedPlanId === plan.id;
              const waUrl = buildPlanWhatsappUrl(
                `Assalam-o-Alaikum SBraille Team! I would like to purchase the ${plan.name} (${plan.annualPriceDisplay} / year).${buildUserSignature()}`
              );

              return (
                <article
                  key={plan.id}
                  aria-label={`${plan.name} — ${plan.annualPriceDisplay} per year`}
                  className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition ${
                    isSelected
                      ? 'bg-slate-900 border-emerald-400 ring-1 ring-emerald-400/50'
                      : plan.recommended
                      ? 'bg-slate-900/90 border-amber-400/60'
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                          {plan.recommended
                            ? 'Organizations for the Blind'
                            : plan.id === 'personal-pro'
                            ? 'Individual Pro'
                            : 'Publishers & Presses'}
                        </span>
                        {isSelected && (
                          <span className="text-[11px] font-extrabold text-emerald-300">
                            Selected
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-extrabold text-white">{plan.name}</h4>
                      <p className="text-xs text-slate-300 leading-relaxed">{plan.audience}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-white tabular-nums">
                          {plan.annualPriceDisplay}
                        </span>
                        <span className="text-xs font-semibold text-slate-400">/ year</span>
                      </div>
                      <div className="text-xs text-emerald-300 font-semibold mt-1 tabular-nums">
                        Extra seats 50% off: {plan.extraSeatPriceDisplay} / seat · Renewal: {plan.renewalPriceDisplay}
                      </div>
                    </div>

                    <ul className="space-y-2 text-xs text-slate-300 pt-1">
                      {plan.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2 leading-relaxed">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex flex-col gap-2">
                    {variant === 'upgrade' && onSelectPlan ? (
                      <button
                        type="button"
                        onClick={() => {
                          setLocalCalcPlanId(plan.id);
                          onSelectPlan(plan.id, Math.max(1, effectiveSeats));
                        }}
                        className={`w-full py-2.5 px-3.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{isSelected ? 'Selected for Application' : `Select ${plan.name}`}</span>
                      </button>
                    ) : (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full py-2.5 px-3.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition ${
                          plan.recommended
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        <MessageSquare className="w-4 h-4 shrink-0" />
                        <span>Get {plan.name} via WhatsApp</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}

                    {variant === 'upgrade' && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                        <span>WhatsApp Username &amp; Plan for Account Details</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Interactive Team Seats & 50% Renewal Estimator */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-300" />
                <span>Need Extra Seats? Quick Team Estimator (50% Off Extra Seats &amp; Renewals)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <label htmlFor={`plan-est-select-${variant}`} className="sr-only">
                  Select plan to estimate seats
                </label>
                <select
                  id={`plan-est-select-${variant}`}
                  value={effectiveCalcPlanId}
                  onChange={(e) => {
                    const nextId = e.target.value as AnnualProPlanItem['id'];
                    setLocalCalcPlanId(nextId);
                    if (variant === 'upgrade' && onSelectPlan) {
                      onSelectPlan(nextId, effectiveSeats);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-semibold"
                >
                  {ANNUAL_PRO_PLANS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.annualPriceDisplay}/yr)
                    </option>
                  ))}
                </select>

                <span className="text-slate-400">Total Seats:</span>
                <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 overflow-hidden">
                  <button
                    type="button"
                    aria-label="Decrease seats"
                    onClick={() => handleSeatsUpdate(effectiveSeats - 1)}
                    className="px-2.5 py-1 text-slate-200 hover:bg-slate-800 font-bold cursor-pointer"
                  >
                    −
                  </button>
                  <span className="px-3 py-1 text-white font-mono font-extrabold tabular-nums">
                    {estimate.totalSeats}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase seats"
                    onClick={() => handleSeatsUpdate(effectiveSeats + 1)}
                    className="px-2.5 py-1 text-slate-200 hover:bg-slate-800 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
                {estimate.extraSeats > 0 && (
                  <span className="text-emerald-300 font-semibold tabular-nums">
                    (1 main + {estimate.extraSeats} extra at 50% off)
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
              <div>
                <div className="text-slate-400">Year 1 Activation</div>
                <div className="text-base font-extrabold text-white tabular-nums">
                  {formatPkr(estimate.firstYearTotalPkr)}
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800 hidden sm:block" aria-hidden="true" />
              <div>
                <div className="text-slate-400">Annual Renewal (50% Off)</div>
                <div className="text-base font-extrabold text-emerald-300 tabular-nums">
                  {formatPkr(estimate.renewalTotalPkr)} / yr
                </div>
              </div>
            </div>
          </div>

          {/* How to Purchase & Activate a Pro Plan (4 Clear Human Steps) */}
          <div className="p-4 sm:p-5 rounded-xl bg-slate-900/75 border border-emerald-500/35 space-y-3.5">
            <div className="space-y-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                How to Activate Your Pro Plan — Simple 4-Step Process
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Every Pro Plan is personally verified and approved by the <strong className="text-white">SBraille Team</strong>. Here is how to get started:
              </p>
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {PRO_PLAN_ACTIVATION_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5"
                >
                  <div className="text-[11px] font-mono font-bold text-amber-300 tabular-nums">
                    STEP {item.step}
                  </div>
                  <div className="text-xs font-extrabold text-white">{item.title}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                </li>
              ))}
            </ol>
          </div>

          {/* Why Choose an Annual Pro Plan? */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {ANNUAL_PRO_BENEFITS.map((benefit) => (
              <div
                key={benefit.title}
                className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-1"
              >
                <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{benefit.title}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Ready to bring effortless Braille tools to your desk or organization? Explore all plans at{' '}
              <strong className="text-slate-200">{SBRAILLE_WEBSITE_DISPLAY}</strong>. Terms and conditions apply.
            </span>
            {variant === 'welcome' && onStartFreeAccount && (
              <button
                type="button"
                onClick={onStartFreeAccount}
                className="text-amber-300 hover:text-amber-200 font-bold underline cursor-pointer"
              >
                Or start with a Free Personal Account →
              </button>
            )}
          </div>
        </div>
      )}

      {/* CATEGORY 2: BOOK CONVERSION CHARGES (PAY-AS-YOU-GO — FEW BOOKS ONLY) */}
      {activeCategory === 'pay-as-you-go' && (
        <div className="space-y-5" role="tabpanel" aria-label="Pay-As-You-Go Book Conversion Charges">
          <div className="p-4 rounded-xl bg-slate-900/80 border border-emerald-500/30 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
              Book Conversion Charges (Pay-As-You-Go) · Ideal for Converting Just a Few Books
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Ideal if you only need to convert a few books and do not want to buy the SBraille Pro plan. For unlimited conversions, we recommend getting an{' '}
              <button
                type="button"
                onClick={() => setActiveCategory('annual-pro')}
                className="text-amber-300 hover:text-amber-200 font-bold underline cursor-pointer"
              >
                SBraille Annual Pro Plan
              </button>{' '}
              at <strong className="text-white">{SBRAILLE_WEBSITE_DISPLAY}</strong>.
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              These rates apply to <strong className="text-white">nursery to matric books, key notes, and similar materials</strong>. For{' '}
              <strong className="text-amber-200">college, university, or custom material</strong>, please message Shahid at{' '}
              <strong className="text-white tabular-nums">{SHAHID_WHATSAPP_DISPLAY}</strong> for a custom quote.
            </p>
          </div>

          {/* 3-Column Per-Page Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PAY_AS_YOU_GO_RATES.map((rate) => (
              <div
                key={rate.id}
                className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2"
              >
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-extrabold">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>{rate.serviceName}</span>
                </div>
                <div className="flex items-baseline gap-1.5 pt-1">
                  <span className="text-2xl font-extrabold text-white tabular-nums">
                    {rate.rateDisplay}
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">{rate.unitLabel}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{rate.description}</p>
              </div>
            ))}
          </div>

          {/* Important Notes + Send PDF CTA */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-8 p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Important Notes Before You Send Your Book</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                {PAY_AS_YOU_GO_NOTES.map((note) => (
                  <li key={note.label} className="leading-relaxed">
                    <strong className="text-white">{note.label}:</strong> {note.detail}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4 p-4 rounded-xl bg-slate-900 border border-emerald-500/40 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-extrabold text-white">Ready to Convert Your Book?</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Send your PDF directly to Shahid on WhatsApp at{' '}
                  <strong className="text-emerald-300 tabular-nums">{SHAHID_WHATSAPP_COMPACT}</strong>. Ready to emboss in less than 3 days.
                </p>
              </div>
              <div className="space-y-2">
                <a
                  href={buildPlanWhatsappUrl(
                    `Assalam-o-Alaikum Shahid Sohail Zafar! I would like to convert a book using SBraille Pay-As-You-Go Book Conversion (Word Rs. 10/page, .brf Rs. 20/page, .dbt Rs. 20/Braille page). I will share my PDF here.${buildUserSignature()}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span>Send PDF on WhatsApp ({SHAHID_WHATSAPP_DISPLAY})</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>

                {variant === 'upgrade' && onSelectPlan && (
                  <button
                    type="button"
                    onClick={() => onSelectPlan('pay-as-you-go', 1)}
                    className={`w-full py-2 px-3 rounded-xl font-bold text-xs border transition cursor-pointer ${
                      selectedPlanId === 'pay-as-you-go'
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    {selectedPlanId === 'pay-as-you-go'
                      ? 'Selected in Request Form Below'
                      : 'Or Log Book Conversion Request Below'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INTERNATIONAL CUSTOMERS QUOTE BAR (ALWAYS VISIBLE) */}
      <div className="p-4 rounded-xl bg-slate-900/90 border border-sky-500/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs font-extrabold text-sky-300 flex items-center gap-1.5">
            <Globe className="w-4 h-4 shrink-0" />
            <span>Joining from Outside Pakistan? International Customers</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            The PKR rates above are tailored for Pakistani customers. If you are an individual, school, NGO, or Braille press located outside Pakistan, please message{' '}
            <strong className="text-white">Shahid Sohail Zafar</strong> on WhatsApp for a personalized international quote in your currency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {variant === 'upgrade' && onSelectPlan && (
            <button
              type="button"
              onClick={() => onSelectPlan('international-quote', Math.max(1, effectiveSeats))}
              className={`px-3.5 py-2.5 rounded-xl font-bold text-xs border transition cursor-pointer ${
                selectedPlanId === 'international-quote'
                  ? 'bg-sky-400 text-slate-950 border-sky-300'
                  : 'bg-slate-950 hover:bg-slate-800 text-sky-200 border-sky-500/40'
              }`}
            >
              {selectedPlanId === 'international-quote'
                ? 'International Quote Selected'
                : 'Request International Quote'}
            </button>
          )}
          <a
            href={buildPlanWhatsappUrl(
              `Assalam-o-Alaikum Shahid Sohail Zafar! I am an international user interested in SBraille Pro / Braille services. Could you please share an international quote?${buildUserSignature()}`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>WhatsApp Shahid for International Quote</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        </div>
      </div>
    </section>
  );
};
