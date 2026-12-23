import React, { useEffect, useRef, useState } from 'react';
import { Crown, X, ArrowRight, MessageSquare, CheckCircle2, Gift, ExternalLink } from 'lucide-react';
import { RegisteredSBrailleUser } from '../types/adminConfig';
import {
  ANNUAL_PRO_PLANS,
  PAY_AS_YOU_GO_RATES,
  SHAHID_WHATSAPP_DISPLAY,
  SHAHID_WHATSAPP_RAW,
  formatPkr,
} from '../data/pricingPlans';
import { screenReader } from '../utils/screenReaderAssistant';
import {
  buildOneDayTrialWhatsappUrl,
  claimOneDayWhatsappTrial,
  getOneDayTrialStatus,
} from '../utils/oneDayTrial';

export interface ProFeaturePromptModalProps {
  isOpen: boolean;
  featureName: string;
  description?: string;
  registeredUser?: RegisteredSBrailleUser | null;
  userToken?: string | null;
  onUserUpdated?: (user: RegisteredSBrailleUser) => void;
  onExplorePlans: () => void;
  onClose: () => void;
}

export const ProFeaturePromptModal: React.FC<ProFeaturePromptModalProps> = ({
  isOpen,
  featureName,
  description,
  registeredUser,
  userToken,
  onUserUpdated,
  onExplorePlans,
  onClose,
}) => {
  const primaryButtonRef = useRef<HTMLButtonElement | null>(null);
  const [trialClaiming, setTrialClaiming] = useState(false);
  const [trialResult, setTrialResult] = useState<{
    tone: 'success' | 'error';
    text: string;
    whatsappUrl?: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    screenReader.announce(
      `${featureName} is a paid SBraille Pro feature. You can explore our Annual Pro Plans or Pay-As-You-Go Book Conversion options to choose what suits you best.`,
      'assertive'
    );
    const timer = window.setTimeout(() => {
      primaryButtonRef.current?.focus();
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, featureName, onClose]);

  if (!isOpen) return null;

  const usernameDisplay = registeredUser?.username
    ? `@${registeredUser.username}`
    : registeredUser?.email || 'my SBraille account';

  const whatsappMessage = [
    `Assalam-o-Alaikum Shahid Sahib,`,
    `I was trying to use "${featureName}" in SBraille and would like to upgrade to a Pro plan that suits my work.`,
    `My SBraille Username: ${usernameDisplay}`,
    registeredUser?.fullName ? `Name: ${registeredUser.fullName}` : null,
    `Could you please guide me on the best plan and share payment account details?`,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappHref = `https://wa.me/${SHAHID_WHATSAPP_RAW}?text=${encodeURIComponent(
    whatsappMessage
  )}`;

  const defaultHumanMessage = `${featureName} is part of our paid SBraille Pro plans. We keep everyday Braille typing, 6-key Perkins unlimited pages, and single-page tools free forever in the Personal Edition—whenever you are ready for full multi-page workflows, direct clipboard copying, proofreading PDFs, or custom Braille tables, you can choose whichever Pro plan fits your needs best.`;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-feature-prompt-title"
      aria-describedby="pro-feature-prompt-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-2xl rounded-xl bg-slate-900 border border-slate-700 text-slate-100 shadow-2xl overflow-hidden my-auto">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-800 bg-slate-950/60">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
              <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>SBraille Pro Edition</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-slate-400">sbraille.ai.studio</span>
            </div>
            <h2
              id="pro-feature-prompt-title"
              className="text-xl font-bold text-white leading-snug"
              style={{ textWrap: 'balance' }}
            >
              Unlock {featureName} with SBraille Pro
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pro feature notice"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5 max-h-[75vh] overflow-y-auto">
          <p
            id="pro-feature-prompt-desc"
            className="text-sm text-slate-200 leading-relaxed"
          >
            {description || defaultHumanMessage}
          </p>

          {(() => {
            const trialStatus = getOneDayTrialStatus(registeredUser);
            const fallbackWa = buildOneDayTrialWhatsappUrl(registeredUser, trialStatus === 'active');

            const handleClaimFromPrompt = async () => {
              if (!userToken) return;
              setTrialClaiming(true);
              setTrialResult(null);
              try {
                const res = await claimOneDayWhatsappTrial(userToken);
                if (res.user) {
                  onUserUpdated?.(res.user);
                }
                if (res.ok) {
                  const msg =
                    res.message ||
                    'Your one-time 1-Day Full Pro Trial is now active for 24 hours!';
                  setTrialResult({
                    tone: 'success',
                    text: msg,
                    whatsappUrl: res.whatsappUrl || fallbackWa,
                  });
                  screenReader.announce(msg, 'assertive');
                } else {
                  const err = res.error || 'Could not activate your 1-day Pro trial.';
                  setTrialResult({ tone: 'error', text: err });
                  screenReader.announce(err, 'assertive');
                }
              } finally {
                setTrialClaiming(false);
              }
            };

            if (trialResult) {
              return (
                <div
                  role={trialResult.tone === 'error' ? 'alert' : 'status'}
                  className={`rounded-lg border p-3.5 text-xs space-y-2 ${
                    trialResult.tone === 'success'
                      ? 'bg-emerald-950/70 border-emerald-500/70 text-emerald-100'
                      : 'bg-rose-950/70 border-rose-500/70 text-rose-100'
                  }`}
                >
                  <div className="font-semibold">{trialResult.text}</div>
                  {trialResult.whatsappUrl && (
                    <a
                      href={trialResult.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Open WhatsApp Message ({SHAHID_WHATSAPP_DISPLAY})</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </div>
              );
            }

            if (trialStatus === 'eligible' && userToken) {
              return (
                <div className="rounded-lg border border-emerald-500/50 bg-emerald-950/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>One-Time Free 1-Day Full Pro Trial</span>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      Try {featureName} and every Pro tool automatically for 24 hours via WhatsApp. Afterwards, your account smoothly returns to the Free Personal Edition.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={trialClaiming}
                    onClick={() => void handleClaimFromPrompt()}
                    className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition"
                  >
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {trialClaiming ? 'Activating...' : 'Start 1-Day Trial via WhatsApp'}
                    </span>
                  </button>
                </div>
              );
            }

            if (trialStatus === 'used') {
              return (
                <div className="rounded-lg border border-slate-700 bg-slate-950/60 px-3.5 py-2.5 text-xs text-slate-300">
                  Your one-time complimentary 1-Day Full Pro Trial has already been used. Choose any Annual Pro Plan or Pay-As-You-Go option below to continue.
                </div>
              );
            }

            return null;
          })()}

          {/* Two-Track Plan Comparison */}
          <div className="space-y-4">
            {/* Track 1: Annual Pro Plans */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  Annual Pro Plans (For Regular &amp; Heavy Usage)
                </h3>
                <span className="text-xs text-slate-400">
                  50% off extra seats &amp; annual renewals
                </span>
              </div>

              <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-950/60">
                {ANNUAL_PRO_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {plan.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {plan.subtitle} · Extra seat {formatPkr(plan.extraSeatPricePkr)}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-amber-300 font-mono tabular-nums whitespace-nowrap shrink-0">
                      {formatPkr(plan.annualPricePkr)} / year
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Track 2: Pay-As-You-Go Book Conversion & International */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 space-y-2">
                <h3 className="text-sm font-semibold text-white">
                  Only Converting a Few Books?
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Skip the annual plan with our Pay-As-You-Go Book Conversion service (Nursery to Matric, ready in under 3 days):
                </p>
                <ul className="space-y-1 text-xs text-slate-200 font-mono tabular-nums">
                  {PAY_AS_YOU_GO_RATES.map((svc) => (
                    <li key={svc.id} className="flex items-center justify-between gap-2">
                      <span className="font-sans text-slate-300 truncate">{svc.serviceName}</span>
                      <span className="text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                        {svc.rateDisplay} / {svc.unitLabel.replace(/^per\s+/i, '')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 space-y-2">
                <h3 className="text-sm font-semibold text-white">
                  Simple 4-Step Activation
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      WhatsApp your username (<strong className="text-white font-mono">{usernameDisplay}</strong>) &amp; chosen plan to <strong className="text-white font-mono tabular-nums">{SHAHID_WHATSAPP_DISPLAY}</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      We share payment account details; once you send your receipt, the SBraille Team activates your plan.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      International users: WhatsApp Shahid directly for a personalized quote.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/80">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-slate-100 underline underline-offset-4 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-amber-400 rounded px-1 py-1"
          >
            Continue with Free Personal Edition
          </button>

          <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-emerald-600/70 bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>WhatsApp {SHAHID_WHATSAPP_DISPLAY}</span>
            </a>

            <button
              ref={primaryButtonRef}
              type="button"
              onClick={onExplorePlans}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <span>Explore Pro Plans &amp; Choose Yours</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
