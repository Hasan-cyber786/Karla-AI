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
