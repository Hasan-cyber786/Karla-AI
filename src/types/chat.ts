import type { PluginToolCallTrace } from './plugins';

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  data: string; // base64 string
  size: number;
}

export interface GroundingSource {
  title?: string;
  uri?: string;
}

export interface GroundingMetadata {
  webSearchQueries?: string[];
  groundingChunks?: Array<{
    web?: {
      uri?: string;
      title?: string;
    };
  }>;
  searchEntryPoint?: {
    renderedContent?: string;
  };
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  attachments?: Attachment[];
  groundingMetadata?: GroundingMetadata;
  pluginCalls?: PluginToolCallTrace[];
  mentionedPlugins?: string[];
  isStreaming?: boolean;
  thinkingContent?: string;
  isThinking?: boolean;
  modelUsed?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
  isPinned?: boolean;
  model: string;
  systemInstruction?: string;
}

export interface AppSettings {
  defaultModel: string;
  enableWebSearch: boolean;
  enableThinking: boolean;
  ttsVoice: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  systemInstruction: string;
  temperature: number;
  autoPlayTts: boolean;
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: 'AI & Agents' | 'Coding' | 'Writing' | 'Reasoning' | 'Productivity' | 'Learning';
  description: string;
  prompt: string;
  iconName: string;
}

export type BlackboxDevMode =
  | 'general'
  | 'code_gen'
  | 'debugger'
  | 'refactor'
  | 'unit_test'
  | 'translate'
  | 'explain'
  | 'sql'
  | 'regex'
  | 'image_to_code'
  | 'git_commit';

export interface BlackboxDevConfig {
  mode: BlackboxDevMode;
  targetLanguage?: string;
  sourceLanguage?: string;
}

