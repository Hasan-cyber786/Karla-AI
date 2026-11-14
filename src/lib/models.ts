export interface ModelIntelligenceOption {
  id: string;
  name: string;
  provider: string;
  tag: string;
  badgeClass: string;
  desc: string;
  requiresPro?: boolean;
}

export const MODEL_INTELLIGENCE_OPTIONS: ModelIntelligenceOption[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    provider: 'Google',
    tag: 'Recommended',
    badgeClass: 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950',
    desc: 'Next-gen intelligence, multimodal, web search & deep reasoning',
    requiresPro: false,
  },
  {
    id: 'gemini-4-carbon',
    name: 'Gemini 4 Carbon',
    provider: 'Google',
    tag: 'Pro Logic',
    badgeClass: 'bg-zinc-200/80 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200',
    desc: 'Heavy-duty systems architecture, complex math & precision coding',
    requiresPro: false,
  },
  {
    id: 'claude-fable-5.2',
    name: 'Claude Fable 5.2',
    provider: 'Anthropic',
    tag: 'Creative',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    desc: 'Expressive long-form prose, nuanced storytelling & editorial craft',
    requiresPro: true,
  },
  {
    id: 'claude-opus-5.5',
    name: 'Claude Opus 5.5',
    provider: 'Anthropic',
    tag: 'Flagship',
    badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300',
    desc: 'Exhaustive research synthesis, rigorous analysis & deep code auditing',
    requiresPro: true,
  },
  {
    id: 'gpt-6-astro',
    name: 'GPT 6 Astro',
    provider: 'OpenAI',
    tag: 'Omni',
    badgeClass: 'bg-stone-200 text-stone-800 dark:bg-stone-800 dark:text-stone-200',
    desc: 'High-velocity scientific reasoning, multi-domain synthesis & tool logic',
    requiresPro: false,
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash Lite',
    provider: 'Google',
    tag: 'Ultra-Fast',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    desc: 'Lightweight, rapid responses for quick queries and low latency',
    requiresPro: false,
  },
];

export function getModelById(id?: string): ModelIntelligenceOption {
  return MODEL_INTELLIGENCE_OPTIONS.find((m) => m.id === id) || MODEL_INTELLIGENCE_OPTIONS[0];
}
