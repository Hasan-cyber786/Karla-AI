export type PaidPlanTier = 'free' | 'pro' | 'max';
export type PlanTier = 'guest' | PaidPlanTier;
export type BillingCycle = 'monthly' | 'annual';

export const GUEST_MESSAGE_LIMIT = 5;
export const FREE_DAILY_MESSAGE_LIMIT = 25;

export interface PlanDefinition {
  id: PaidPlanTier;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  badgeText: string;
  accentGradient: string;
  messageLimitLabel: string;
  features: string[];
}

export const PLAN_CATALOG: PlanDefinition[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Signed-in access for longer daily sessions',
    monthlyPrice: 0,
    annualPrice: 0,
    badgeText: 'FREE',
    accentGradient: 'from-zinc-500 to-zinc-700',
    messageLimitLabel: '25 messages / day',
    features: [
      'Google account sign-in & cloud history sync',
      '25 messages per day (5x longer than guest trial)',
      'Gemini 4 Hydrogen, Gemini 4 Carbon, GPT 6 Astro & Flash Lite',
      'Voice dictation, TTS read-aloud & Canvas preview',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Unlimited power with all flagship intelligence models',
    monthlyPrice: 110,
    annualPrice: 1110,
    badgeText: 'PRO',
    accentGradient: 'from-zinc-800 via-zinc-900 to-black',
    messageLimitLabel: 'Unlimited messages',
    features: [
      'Unlimited daily messages with priority routing',
      'Unlock Claude Fable 5.2 & Claude Opus 5.5',
      'Deep Think extended reasoning & Live Web Search',
      'Full Developer Studio & unlimited code artifacts',
    ],
  },
  {
    id: 'max',
    name: 'Max',
    tagline: 'Maximum throughput, deep research & early model access',
    monthlyPrice: 250,
    annualPrice: 2500,
    badgeText: 'MAX',
    accentGradient: 'from-amber-500 via-orange-500 to-rose-500',
    messageLimitLabel: 'Unlimited + Priority',
    features: [
      'Everything in Pro with ultra-priority throughput',
      'Extended multi-turn memory & deep research priority',
      'First access to experimental next-gen intelligence models',
      'Dedicated studio power-user workflow exports',
    ],
  },
];

export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isPaidPlan(plan: PlanTier): boolean {
  return plan === 'pro' || plan === 'max';
}
