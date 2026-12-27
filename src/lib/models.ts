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
  {
    id: 'gpt-5.4-mini',
    name: 'GPT 5.4 Mini',
    provider: 'OpenAI',
    tag: 'Fast',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
    desc: 'Crisp everyday drafting, rapid Q&A, concise summaries & checklists',
    requiresPro: false,
  },
  {
    id: 'deepseek-v4-lite',
    name: 'DeepSeek V4 Lite',
    provider: 'DeepSeek',
    tag: 'Coder',
    badgeClass: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300',
    desc: 'Fast debugging, clean algorithm walkthroughs, SQL & quick code generation',
    requiresPro: false,
  },
  {
    id: 'llama-4.5-scout',
    name: 'Llama 4.5 Scout',
    provider: 'Meta',
    tag: 'Open',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
    desc: 'Versatile assistant for brainstorming, study guides & clear explanations',
    requiresPro: false,
  },
  {
    id: 'qwen-3.5-turbo',
    name: 'Qwen 3.5 Turbo',
    provider: 'Alibaba',
    tag: 'Multilingual',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300',
    desc: 'High-speed translation, cross-language writing & structured formatting',
    requiresPro: false,
  },
  {
    id: 'gemini-4-helium-ultra',
    name: 'Gemini 4 Helium Ultra',
    provider: 'Google',
    tag: 'Deep Think',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
    desc: 'Maximum reasoning depth, multi-step proofs & long-context research',
    requiresPro: true,
  },
  {
    id: 'gpt-6-nova-pro',
    name: 'GPT 6 Nova Pro',
    provider: 'OpenAI',
    tag: 'Reasoning',
    badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300',
    desc: 'Executive strategy, financial modeling, formal logic & deep critique',
    requiresPro: true,
  },
  {
    id: 'claude-sonnet-5.3',
    name: 'Claude Sonnet 5.3',
    provider: 'Anthropic',
    tag: 'Balanced',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300',
    desc: 'Refined software engineering, UI architecture, specs & crisp prose',
    requiresPro: true,
  },
  {
    id: 'deepseek-r2-pro',
    name: 'DeepSeek R2 Pro',
    provider: 'DeepSeek',
    tag: 'Quant',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
    desc: 'Step-by-step symbolic math, competitive coding & formal verification',
    requiresPro: true,
  },
  {
    id: 'grok-4.5-max',
    name: 'Grok 4.5 Max',
    provider: 'xAI',
    tag: 'Live Intel',
    badgeClass: 'bg-zinc-200 text-zinc-900 dark:bg-zinc-700 dark:text-zinc-100',
    desc: 'Direct trend synthesis, sharp tech analysis & contrarian stress-testing',
    requiresPro: true,
  },
  {
    id: 'mistral-large-4',
    name: 'Mistral Large 4',
    provider: 'Mistral',
    tag: 'Enterprise',
    badgeClass: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300',
    desc: 'Precision policy analysis, European multilingual fluency & formal reports',
    requiresPro: true,
  },
];

export function getModelById(id?: string): ModelIntelligenceOption {
  return MODEL_INTELLIGENCE_OPTIONS.find((m) => m.id === id) || MODEL_INTELLIGENCE_OPTIONS[0];
}
