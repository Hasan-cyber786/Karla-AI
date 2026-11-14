import React from 'react';
import { X, Lock, Sparkles, Check, Crown, Loader2, ShieldCheck } from 'lucide-react';
import { useAuthPlan } from '../contexts/AuthPlanContext';
import { FREE_DAILY_MESSAGE_LIMIT, GUEST_MESSAGE_LIMIT } from '../lib/plans';

export const AuthGateModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalReason,
    closeAuthModal,
    signInWithGoogle,
    isSigningIn,
    authError,
    openUpgradeModal,
    guestMessagesUsed,
  } = useAuthPlan();

  if (!isAuthModalOpen) return null;

  const isLimitReached = authModalReason === 'guest_limit';
  const isUpgradeLogin = authModalReason === 'upgrade_login';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 dark:bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl p-[1px] bg-gradient-to-br from-zinc-200 via-white to-zinc-300 dark:from-zinc-700 dark:via-zinc-800 dark:to-zinc-900 shadow-[0_24px_70px_rgba(24,24,27,0.18)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
        <div className="relative rounded-[23px] bg-gradient-to-b from-white via-zinc-50 to-zinc-100 dark:from-zinc-900 dark:via-zinc-950 dark:to-black p-6 sm:p-7 overflow-hidden">
          <button
            onClick={closeAuthModal}
            className="absolute top-4 right-4 p-2 rounded-xl text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Icon Badge */}
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-white via-zinc-100 to-zinc-200 dark:from-zinc-800 dark:via-zinc-900 dark:to-zinc-950 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center mb-4 shadow-sm">
            {isLimitReached ? (
              <Lock className="w-5 h-5 text-zinc-900 dark:text-white" />
            ) : (
              <Sparkles className="w-5 h-5 text-zinc-900 dark:text-white" />
            )}
          </div>

          <h2 className="text-xl font-bold text-zinc-900 dark:text-white tracking-tight">
            {isLimitReached
              ? 'Guest trial limit reached'
              : isUpgradeLogin
              ? 'Sign in to upgrade your plan'
              : 'Sign in to Chat AI'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
            {isLimitReached
              ? `You’ve used all ${guestMessagesUsed}/${GUEST_MESSAGE_LIMIT} guest messages. Sign in with Google to continue chatting for longer use and sync your conversations.`
              : isUpgradeLogin
              ? 'Sign in with your Google account first so your Pro or Max subscription stays synced across sessions.'
              : `Sign in to unlock ${FREE_DAILY_MESSAGE_LIMIT} messages per day, cloud conversation history, and paid plan upgrades.`}
          </p>

          {/* Benefits */}
          <div className="mt-5 p-3.5 rounded-2xl bg-white/85 dark:bg-zinc-900/80 border border-zinc-200/90 dark:border-zinc-800 space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300 shadow-xs">
            <div className="flex items-center gap-2.5">
              <span className="p-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400">
                <Check className="w-3 h-3" />
              </span>
              <span>
                <strong>{FREE_DAILY_MESSAGE_LIMIT} messages / day</strong> on Free plan (5x longer trial)
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="p-1 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                <Check className="w-3 h-3" />
              </span>
              <span>Save & sync conversations securely to your account</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="p-1 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400">
                <Crown className="w-3 h-3" />
              </span>
              <span>Option to upgrade to Pro or Max for unlimited use</span>
            </div>
          </div>

          {authError && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            disabled={isSigningIn}
            className="mt-5 w-full flex items-center justify-center gap-3 px-4 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-sm shadow-md transition-all cursor-pointer disabled:opacity-60"
          >
            {isSigningIn ? (
              <Loader2 className="w-4 h-4 animate-spin text-white dark:text-zinc-900" />
            ) : (
              <svg className="w-4 h-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
            )}
            <span>{isSigningIn ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <div className="mt-4 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Secured by Firebase Auth
            </span>
            <button
              type="button"
              onClick={() => {
                closeAuthModal();
                openUpgradeModal('manual');
              }}
              className="text-zinc-800 dark:text-zinc-200 hover:text-black dark:hover:text-white font-semibold cursor-pointer"
            >
              View Pro & Max Plans →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
