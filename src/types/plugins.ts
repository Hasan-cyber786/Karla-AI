export type PluginCategory =
  | 'all'
  | 'web'
  | 'productivity'
  | 'developer'
  | 'data'
  | 'custom';

export type PluginPermissionMode = 'auto' | 'ask';

export type PluginConnectorType = 'builtin' | 'skill' | 'http_action';

export interface PluginHeaderEntry {
  key: string;
  value: string;
}

export interface PluginHttpActionConfig {
  method: 'GET' | 'POST';
  endpointUrl: string;
  queryParam?: string;
  headers?: PluginHeaderEntry[];
  bodyTemplate?: string;
}

export interface PluginDefinition {
  id: string;
  name: string;
  shortHandle: string; // e.g. 'weather', used for @weather mentions
  description: string;
  category: Exclude<PluginCategory, 'all'>;
  iconName:
    | 'Globe'
    | 'FileCode'
    | 'BookOpen'
    | 'GraduationCap'
    | 'Calculator'
    | 'CloudSun'
    | 'Coins'
    | 'Clock'
    | 'Github'
    | 'Newspaper'
    | 'BookText'
    | 'Braces'
    | 'Plug'
    | 'Sparkles'
    | 'Webhook';
  connectorType: PluginConnectorType;
  developer: string;
  version: string;
  capabilities: string[];
  examplePrompts: string[];
  defaultEnabled: boolean;
  toolName?: string;
  skillInstruction?: string;
  httpConfig?: PluginHttpActionConfig;
  isCustom?: boolean;
}

export interface PluginUserState {
  enabled: boolean;
  permissionMode: PluginPermissionMode;
}

export type PluginStateMap = Record<string, PluginUserState>;

export type PluginCallStatus =
  | 'running'
  | 'completed'
  | 'error'
  | 'awaiting_approval'
  | 'denied';

export interface PluginToolCallTrace {
  id: string;
  pluginId: string;
  pluginName: string;
  toolName: string;
  args: Record<string, unknown>;
  status: PluginCallStatus;
  resultSummary?: string;
  resultData?: unknown;
  durationMs?: number;
  sourceUrl?: string;
  error?: string;
  timestamp: number;
}

export interface PluginActivityEntry {
  id: string;
  pluginId: string;
  pluginName: string;
  toolName: string;
  argsPreview: string;
  status: 'completed' | 'error' | 'denied';
  resultSummary?: string;
  durationMs?: number;
  sourceUrl?: string;
  timestamp: number;
}
