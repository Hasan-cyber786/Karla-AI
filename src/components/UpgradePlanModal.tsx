import React, { useState } from 'react';
import {
  X,
  Crown,
  Check,
  Sparkles,
  Zap,
  Loader2,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useAuthPlan } from '../contexts/AuthPlanContext';
import { BillingCycle, PaidPlanTier, PLAN_CATALOG } from '../lib/plans';

export const UpgradePlanModal: React.FC = () => {
  const {
    user,
    activePlan,
    userProfile,
    isUpgradeModalOpen,
    upgradeModalReason,
    closeUpgradeModal,
    openAuthModal,
    upgradePlan,
    isUpgrading,
  } = useAuthPlan();

  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    userProfile?.billingCycle || 'monthly'
  );
  const [checkoutTarget, setCheckoutTarget] = useState<PaidPlanTier | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isUpgradeModalOpen) return null;

  const headerSubtitle =
    upgradeModalReason === 'daily_limit'
      ? 'You reached today’s 25-message Free limit. Upgrade to Pro or Max for unlimited conversations.'
      : upgradeModalReason === 'pro_model'
      ? 'Unlock Claude Fable 5.2 and Claude Opus 5.5 with a Pro or Max plan.'
      : 'Choose the plan that matches your workflow. Upgrade anytime for unlimited messages and flagship models.';

  const handleSelectPlan = async (planId: PaidPlanTier) => {
    setSuccessMessage(null);
    if (!user) {
      closeUpgradeModal();
      openAuthModal('upgrade_login');
      return;
    }

    if (planId === 'free') {
      await upgradePlan('free', billingCycle);
      setCheckoutTarget(null);
      setSuccessMessage('Switched to Free plan.');
      return;
    }

    setCheckoutTarget(planId);
  };

  const handleConfirmUpgrade = async () => {
    if (!checkoutTarget) return;
    await upgradePlan(checkoutTarget, billingCycle);
    const chosen = PLAN_CATALOG.find((p) => p.id === checkoutTarget);
    setCheckoutTarget(null);
    setSuccessMessage(`${chosen?.name || 'Paid'} plan activated! Unlimited access is now unlocked.`);
  };

  const checkoutPlan = checkoutTarget
    ? PLAN_CATALOG.find((p) => p.id === checkoutTarget)
    : null;
  const checkoutPrice = checkoutPlan
    ? billingCycle === 'annual'
      ? checkoutPlan.annualPrice
      : checkoutPlan.monthlyPrice
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 dark:bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl p-[1px] bg-gradient-to-br from-zinc-200 via-white to-zinc-300 dark:from-zinc-700 dark:via-zinc-800 dark:to-zinc-900 shadow-[0_25px_80px_rgba(24,24,27,0.18)] dark:shadow-[0_25px_80px_rgba(0,0,0,0.7)]">
        <div className="relative rounded-[23px] bg-gradient-to-b from-white via-zinc-50 to-zinc-100 dark:from-zinc-900 dark:via-zinc-950 dark:to-black p-5 sm:p-7">
          {/* Close Button */}
          <button
            onClick={() => {
              setCheckoutTarget(null);
              setSuccessMessage(null);
              closeUpgradeModal();
            }}
            className="absolute top-4 right-4 p-2 rounded-xl text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Header */}
          <div className="text-center max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 mb-3 shadow-xs">
              <Crown className="w-3.5 h-3.5 text-amber-500" />
              <span>Chat AI Plans & Upgrades</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              Upgrade for Unlimited Intelligence
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
              {headerSubtitle}
            </p>

            {/* Billing Cycle Switch */}
            <div className="inline-flex items-center gap-1 p-1 mt-5 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  billingCycle === 'annual'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <span>Annual</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  Save
                </span>
              </button>
            </div>
          </div>

          {successMessage && (
            <div className="mt-5 max-w-xl mx-auto p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Checkout Confirmation Drawer */}
          {checkoutPlan ? (
            <div className="mt-6 max-w-lg mx-auto rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
                    Plan Upgrade Summary
                  </span>
                  <h3 className="text-lg font-bold text-zinc-900 dark:text-white mt-0.5">
                    Chat AI {checkoutPlan.name} ({billingCycle === 'annual' ? 'Annual' : 'Monthly'})
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-zinc-900 dark:text-white">${checkoutPrice}</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {billingCycle === 'annual' ? 'per year' : 'per month'}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Account</span>
                  <span className="font-medium text-zinc-900 dark:text-white truncate max-w-[240px]">
                    {user?.email || user?.displayName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Quota</span>
                  <span className="text-zinc-900 dark:text-white font-medium">{checkoutPlan.messageLimitLabel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Billing Mode</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">Instant Plan Activation</span>
                </div>
              </div>

              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                This environment activates your upgraded subscription tier immediately in your account profile without charging a real credit card.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCheckoutTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmUpgrade}
                  disabled={isUpgrading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  {isUpgrading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Zap className="w-4 h-4 text-amber-400 dark:text-amber-500" />
                  )}
                  <span>{isUpgrading ? 'Activating...' : `Activate ${checkoutPlan.name} Plan`}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Plan Cards Grid */
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {PLAN_CATALOG.map((plan) => {
                const isCurrent = activePlan === plan.id;
                const price =
                  billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
                const isProHighlight = plan.id === 'pro';

                return (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col rounded-2xl p-5 transition-all ${
                      isProHighlight
                        ? 'bg-gradient-to-b from-white via-zinc-50 to-zinc-100 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 border-2 border-zinc-900 dark:border-zinc-200 shadow-[0_14px_40px_-10px_rgba(24,24,27,0.16)] dark:shadow-[0_14px_40px_-10px_rgba(0,0,0,0.6)]'
                        : 'bg-white/90 dark:bg-zinc-900/75 border border-zinc-200 dark:border-zinc-800 shadow-xs'
                    }`}
                  >
                    {isProHighlight && (
                      <div className="absolute -top-2.5 right-4 px-2.5 py-0.5 rounded-full bg-zinc-900 dark:bg-white text-[10px] font-bold text-white dark:text-zinc-900 shadow-sm">
                        MOST POPULAR
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                        <span>{plan.name}</span>
                      </h3>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-gradient-to-r ${plan.accentGradient} text-white dark:border dark:border-zinc-700`}
                      >
                        {plan.badgeText}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 min-h-[32px]">{plan.tagline}</p>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-zinc-900 dark:text-white">${price}</span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {billingCycle === 'annual' ? '/ year' : '/ month'}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-700 dark:text-zinc-300 font-medium mt-1">
                      {plan.messageLimitLabel}
                    </div>

                    <div className="my-4 border-t border-zinc-200 dark:border-zinc-800" />

                    <ul className="space-y-2.5 flex-1 text-xs text-zinc-700 dark:text-zinc-300">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                          <span className="leading-snug">{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      disabled={isCurrent || isUpgrading}
                      onClick={() => handleSelectPlan(plan.id)}
                      className={`mt-5 w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isCurrent
                          ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 cursor-default'
                          : isProHighlight
                          ? 'bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 shadow-md cursor-pointer'
                          : plan.id === 'max'
                          ? 'bg-gradient-to-r from-zinc-800 to-zinc-950 hover:from-zinc-700 hover:to-zinc-900 dark:from-zinc-200 dark:to-white dark:hover:from-white dark:hover:to-zinc-100 text-white dark:text-zinc-900 shadow-md cursor-pointer'
                          : 'bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 cursor-pointer'
                      }`}
                    >
                      {isCurrent ? (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" />
                          <span>Current Plan</span>
                        </>
                      ) : !user && plan.id !== 'free' ? (
                        <>
                          <span>Sign in to Upgrade</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      ) : !user && plan.id === 'free' ? (
                        <>
                          <span>Sign in for Free Plan</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          <span>
                            {plan.id === 'free' ? 'Switch to Free' : `Upgrade to ${plan.name}`}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Subscription & usage status synced securely via Firestore
            </span>
            <span>Cancel or switch plans anytime</span>
          </div>
        </div>
      </div>
    </div>
  );
};
