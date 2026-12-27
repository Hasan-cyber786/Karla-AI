import { Conversation, AppSettings, PromptTemplate } from '../types/chat';

const STORAGE_KEYS = {
  CONVERSATIONS: 'omnichat_conversations_v1',
  ACTIVE_ID: 'omnichat_active_id_v1',
  SETTINGS: 'omnichat_settings_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  defaultModel: 'gemini-4-hydrogen',
  enableWebSearch: false,
  enableThinking: false,
  ttsVoice: 'Kore',
  systemInstruction:
    'You are an exceptionally capable, thoughtful, and versatile AI assistant able to answer any type of question accurately—spanning general knowledge, science, math, coding, research, writing, language translation, everyday advice, images, and documents. Explain clearly, structure complex answers well, and reason step by step when needed.',
  temperature: 0.7,
  autoPlayTts: false,
};

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: 'code-review',
    title: 'Senior Code Review',
    category: 'Coding',
    description: 'Deep dive code review focusing on security, performance & architecture',
    prompt: 'Please act as a Principal Software Engineer. Conduct a rigorous review of this code. Look for performance bottlenecks, edge cases, type safety, security flaws, and suggest idiomatic refactoring:\n\n```typescript\n\n```',
    iconName: 'Code2',
  },
  {
    id: 'architecture-design',
    title: 'System Architecture Design',
    category: 'Coding',
    description: 'Design scalable, resilient distributed systems',
    prompt: 'Design a high-scale, resilient system architecture for [system idea]. Outline the API boundaries, database choices (SQL vs NoSQL), caching layers, message queues, failure modes, and scalability bottlenecks.',
    iconName: 'Layers',
  },
  {
    id: 'first-principles',
    title: 'First Principles Breakdown',
    category: 'Reasoning',
    description: 'Deconstruct complex topics down to fundamental truths',
    prompt: 'Explain [complex concept] from first principles. Break it down into its fundamental axioms, show how they build upon each other, and provide an intuitive mental model with real-world analogies.',
    iconName: 'Brain',
  },
  {
    id: 'executive-summary',
    title: 'Executive Brief & Strategy',
    category: 'Writing',
    description: 'Transform complex notes or documents into an executive summary',
    prompt: 'Transform the following information into a high-impact Executive Brief. Include: 1) Executive Summary (3 bullets), 2) Core Strategic Opportunities, 3) Key Risks & Mitigations, 4) Recommended Next Actions:\n\n',
    iconName: 'FileText',
  },
  {
    id: 'debugging-partner',
    title: 'Root Cause Detective',
    category: 'Coding',
    description: 'Debug stubborn errors systematically with root cause analysis',
    prompt: 'I am encountering the following error/bug. Walk me through a systematic troubleshooting strategy: 1) Most probable root causes, 2) Diagnostic steps/logs to verify, 3) Complete code fix with explanation.\n\nError:\n',
    iconName: 'Bug',
  },
  {
    id: 'socratic-tutor',
    title: 'Socratic Learning Tutor',
    category: 'Learning',
    description: 'Learn anything deeply through guided inquiry and questions',
    prompt: 'Act as a world-class Socratic tutor. I want to deeply understand [topic]. Instead of lecturing me with a wall of text, ask me 1 or 2 targeted questions to test my understanding, and guide me step-by-step toward the core insights.',
    iconName: 'Sparkles',
  },
  {
    id: 'ai-agent-blueprint',
    title: 'Autonomous AI Agent Blueprint',
    category: 'AI & Agents',
    description: 'Architect reliable multi-step AI agents with tools, memory & human oversight',
    prompt: 'Act as a Staff AI Systems Architect. Design an end-to-end AI agent for [goal or workflow]. Include: 1) Clear objective & trigger conditions, 2) Tool/plugin calls needed and expected inputs/outputs, 3) Short-term & long-term memory design, 4) Failure recovery & loop-prevention limits, 5) Human-in-the-loop approval checkpoints, and 6) Measurable success metrics and eval tests.',
    iconName: 'Bot',
  },
  {
    id: 'rag-pipeline-architect',
    title: 'RAG & Context Engineering Spec',
    category: 'AI & Agents',
    description: 'Build grounded retrieval systems that minimize hallucinations and cite sources',
    prompt: 'Design a production-ready RAG (Retrieval-Augmented Generation) and context engineering pipeline for [knowledge base / use case]. Cover: 1) Ingestion & chunking strategy, 2) Hybrid search (keyword + semantic vector) and reranking, 3) Context window budgeting & freshness rules, 4) Citation grounding format, 5) Hallucination guardrails & fallback behavior when evidence is missing, and 6) An evaluation harness (recall, faithfulness, latency).',
    iconName: 'Database',
  },
  {
    id: 'prompt-optimizer',
    title: 'Meta-Prompt Optimizer & Evals',
    category: 'AI & Agents',
    description: 'Transform rough prompts into reliable, tested production instructions',
    prompt: 'Act as a Prompt Engineering Specialist. Analyze and upgrade the draft prompt below. Deliver: 1) Critique of ambiguities or failure modes, 2) A crisp, structured v2 prompt with explicit role, constraints, and output format, 3) 2 concise few-shot examples, 4) 5 edge-case test inputs to evaluate it, and 5) A pass/fail scoring rubric.\n\nDraft prompt:\n',
    iconName: 'Wand2',
  },
  {
    id: 'mcp-tool-schema',
    title: 'Tool & Connector Schema Designer',
    category: 'AI & Agents',
    description: 'Turn APIs into strict, safe function-calling & connector schemas',
    prompt: 'Convert the following API or capability into clean AI tool/connector definitions. Provide: 1) JSON function schemas with strict types and concise descriptions, 2) Input validation & security constraints (permissions, rate limits, URL checks), 3) Example valid and invalid tool calls, and 4) Graceful error responses the model can reason over.\n\nCapability / API notes:\n',
    iconName: 'Plug',
  },
  {
    id: 'ai-safety-redteam',
    title: 'AI Safety & Red-Team Audit',
    category: 'AI & Agents',
    description: 'Stress-test AI apps against prompt injection, data leaks & unsafe actions',
    prompt: 'Act as an AI Security & Red-Team Reviewer. Audit the AI feature described below for: 1) Direct and indirect prompt injection risks, 2) Sensitive data leakage or cross-user exposure, 3) Over-permissive tool/action execution, 4) Hallucination liabilities in high-stakes outputs, and 5) Prioritized mitigations with concrete test cases.\n\nFeature description:\n',
    iconName: 'ShieldCheck',
  },
  {
    id: 'ai-code-migration',
    title: 'Legacy-to-Modern Migration Plan',
    category: 'Coding',
    description: 'Modernize legacy codebases safely with incremental phases & rollback checks',
    prompt: 'Create a low-risk, incremental migration plan to modernize [legacy stack/module] into [target stack]. Break it into shippable phases with: 1) Dependency & risk audit, 2) Compatibility adapters/feature flags, 3) Automated characterization tests to lock behavior, 4) Rollback triggers, and 5) A concrete first PR checklist.',
    iconName: 'GitBranch',
  },
  {
    id: 'perf-cost-optimizer',
    title: 'LLM Latency & Cost Optimizer',
    category: 'Coding',
    description: 'Cut token bills, speed up streaming & eliminate model timeout bottlenecks',
    prompt: 'Audit this AI application flow to optimize speed, reliability, and cost. Recommend: 1) Model routing (fast lightweight vs deep reasoning tiers), 2) Prompt/context compression and caching strategies, 3) Timeout, fallback, and retry policies, 4) Streaming UX improvements, and 5) Estimated latency/token savings.\n\nCurrent flow:\n',
    iconName: 'Gauge',
  },
  {
    id: 'decision-matrix',
    title: 'Steelman & Decision Matrix',
    category: 'Reasoning',
    description: 'Evaluate high-stakes choices with weighted trade-offs & counter-arguments',
    prompt: 'Help me decide between [Option A] and [Option B] (context: [goal/constraints]). Provide: 1) The strongest steelman argument for each option, 2) A weighted decision matrix table (Criteria, Weight, Scores, Reasoning), 3) Hidden assumptions and second-order effects, 4) Pre-mortem: how each option could fail in 12 months, and 5) A clear recommendation with reversibility notes.',
    iconName: 'Scale',
  },
  {
    id: 'future-scenarios',
    title: 'AI Era Scenario Forecasting',
    category: 'Reasoning',
    description: 'Map realistic 1-, 3-, and 5-year shifts from advancing AI technology',
    prompt: 'Analyze how accelerating AI capabilities (agents, multimodal reasoning, automation) are likely to reshape [industry, business, or career] over the next 1, 3, and 5 years. Outline: 1) Conservative, Baseline, and Disruptive scenarios, 2) Skills or moats that gain value vs commoditize, 3) Early signals to watch, and 4) High-leverage moves to make in the next 90 days.',
    iconName: 'Compass',
  },
  {
    id: 'workflow-automation',
    title: 'AI Workflow Automation Plan',
    category: 'Productivity',
    description: 'Convert repetitive manual tasks into reliable AI-assisted pipelines',
    prompt: 'Help me automate this recurring workflow: [describe task, frequency, and current tools]. Map out: 1) Steps best handled by deterministic scripts vs AI reasoning, 2) Exact prompts and structured templates for each AI step, 3) Data handoffs/integrations needed, 4) Quality-check step before final output, and 5) Estimated time saved per week.',
    iconName: 'Workflow',
  },
  {
    id: 'meeting-to-action',
    title: 'Meeting Notes to Action Spec',
    category: 'Productivity',
    description: 'Extract decisions, owners, blockers & ready-to-send follow-ups in seconds',
    prompt: 'Distill the raw notes or transcript below into a crisp action brief containing: 1) Decisions made, 2) Action items table (Task, Owner, Due Date, Priority), 3) Unresolved questions & blockers, 4) Next meeting agenda, and 5) A short, professional follow-up message ready to send.\n\nNotes / Transcript:\n',
    iconName: 'CheckSquare',
  },
  {
    id: 'prd-one-pager',
    title: 'AI Feature PRD One-Pager',
    category: 'Productivity',
    description: 'Write a crisp product spec with UX flows, metrics & launch readiness',
    prompt: 'Draft a sharp 1-page Product Requirements Document (PRD) for [AI feature or app idea]. Include: 1) User problem & target persona, 2) Proposed solution & core UX flow, 3) Required AI models, data sources, or plugins, 4) Quality bar, edge cases, and privacy guardrails, 5) Success KPIs, and 6) MVP scope vs v2.',
    iconName: 'Rocket',
  },
  {
    id: 'thought-leadership',
    title: 'High-Signal Tech Post & Thread',
    category: 'Writing',
    description: 'Craft sharp, original AI & tech commentary without hype or clichés',
    prompt: 'Help me write a clear, insightful [LinkedIn post / X thread / newsletter intro] on [topic or observation]. Rules: zero generic AI buzzwords, no "In today’s fast-paced world" openers, lead with a concrete observation or surprising trade-off, keep sentences punchy, and end with a genuine discussion question. Provide 2 hook variations and the full polished draft.',
    iconName: 'PenTool',
  },
  {
    id: 'ai-career-upskill',
    title: '90-Day AI Upskilling Roadmap',
    category: 'Learning',
    description: 'Build a hands-on weekly plan to stay ahead in the modern AI landscape',
    prompt: 'Build a practical 90-day AI upskilling roadmap tailored to my role as [your role] with current experience level [beginner/intermediate/advanced]. Weekly time budget: [hours/week]. Organize into 3 monthly sprints covering core concepts, modern tools/agents, and 3 portfolio-ready hands-on projects with clear milestones and free/high-signal resources.',
    iconName: 'GraduationCap',
  },
];

export function getStoredConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    if (!raw) {
      return [createStarterConversation()];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Remove legacy starter welcome message so the front page starts clean
      return parsed.map((c: Conversation) => {
        const updatedModel = c.model === 'gemini-3.8-flash' ? 'gemini-4-hydrogen' : c.model;
        if (c.messages?.some((m: any) => m.id === 'msg-welcome-ai')) {
          return {
            ...c,
            model: updatedModel,
            title: 'New Conversation',
            messages: c.messages.filter((m: any) => m.id !== 'msg-welcome-ai'),
          };
        }
        return { ...c, model: updatedModel };
      });
    }
    return [createStarterConversation()];
  } catch (e) {
    console.error('Failed to read conversations from localStorage:', e);
    return [createStarterConversation()];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
  } catch (e) {
    console.error('Failed to save conversations:', e);
  }
}

export function getStoredActiveId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_ID);
  } catch {
    return null;
  }
}

export function saveActiveId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, id);
  } catch (e) {
    console.error('Failed to save active id:', e);
  }
}

export function getStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    if (parsed.defaultModel === 'gemini-3.8-flash') {
      parsed.defaultModel = 'gemini-4-hydrogen';
    }
    return parsed;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
}

export function createStarterConversation(): Conversation {
  const id = 'chat-' + Date.now();
  return {
    id,
    title: 'New Conversation',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    model: 'gemini-4-hydrogen',
    messages: [],
  };
}
