import {
  PluginActivityEntry,
  PluginDefinition,
  PluginStateMap,
} from '../types/plugins';

const STORAGE_KEYS = {
  PLUGIN_STATE: 'karla_plugin_state_v1',
  CUSTOM_PLUGINS: 'karla_custom_plugins_v1',
  PLUGIN_ACTIVITY: 'karla_plugin_activity_v1',
};

export const PLUGIN_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'web', label: 'Web & Research' },
  { id: 'productivity', label: 'Productivity' },
  { id: 'developer', label: 'Developer' },
  { id: 'data', label: 'Data & Utilities' },
  { id: 'custom', label: 'Custom' },
] as const;

export const BUILTIN_PLUGINS: PluginDefinition[] = [
  {
    id: 'web-search',
    name: 'Live Web Search',
    shortHandle: 'search',
    description:
      'Search the live web for breaking news, real-time prices, sports scores, and cited up-to-date answers.',
    category: 'web',
    iconName: 'Globe',
    connectorType: 'builtin',
    developer: 'Karla Core',
    version: '1.0',
    capabilities: ['Real-time search', 'Source citations'],
    examplePrompts: [
      'What are the top technology news stories today?',
      'Compare current flagship smartphone releases',
    ],
    defaultEnabled: false,
    toolName: 'google_search',
  },
  {
    id: 'url-reader',
    name: 'Web Page Reader',
    shortHandle: 'fetch',
    description:
      'Open, read, and summarize public web pages, documentation links, and articles directly inside chat.',
    category: 'web',
    iconName: 'FileCode',
    connectorType: 'builtin',
    developer: 'Karla Core',
    version: '1.0',
    capabilities: ['Page extraction', 'Link summarization'],
    examplePrompts: [
      'Summarize https://en.wikipedia.org/wiki/Artificial_intelligence',
    ],
    defaultEnabled: true,
    toolName: 'fetch_web_page',
  },
  {
    id: 'wikipedia',
    name: 'Wikipedia',
    shortHandle: 'wiki',
    description:
      'Verify facts, biographies, history, and scientific definitions with live Wikipedia article summaries.',
    category: 'web',
    iconName: 'BookOpen',
    connectorType: 'builtin',
    developer: 'Wikimedia',
    version: '1.0',
    capabilities: ['Encyclopedia search', 'Verified summaries'],
    examplePrompts: [
      'Use @wiki to summarize the James Webb Space Telescope',
      'Look up Ada Lovelace on Wikipedia',
    ],
    defaultEnabled: true,
    toolName: 'wikipedia_lookup',
  },
  {
    id: 'arxiv-scholar',
    name: 'arXiv Research',
    shortHandle: 'arxiv',
    description:
      'Search peer-reviewed preprints and academic papers across computer science, physics, math, and AI.',
    category: 'web',
    iconName: 'GraduationCap',
    connectorType: 'builtin',
    developer: 'arXiv.org',
    version: '1.0',
    capabilities: ['Paper search', 'Abstracts & PDF links'],
    examplePrompts: [
      'Find recent arXiv papers on sparse mixture of experts',
      'Search @arxiv for transformer efficiency papers',
    ],
    defaultEnabled: false,
    toolName: 'arxiv_search',
  },
  {
    id: 'calculator',
    name: 'Precision Calculator',
    shortHandle: 'calc',
    description:
      'Evaluate exact arithmetic, algebra, trigonometry, exponents, roots, percentages, and scientific expressions.',
    category: 'productivity',
    iconName: 'Calculator',
    connectorType: 'builtin',
    developer: 'Karla Core',
    version: '1.0',
    capabilities: ['Exact evaluation', 'Scientific functions'],
    examplePrompts: [
      'Calculate (14850 * 1.18)^2 / sqrt(289)',
      'What is 15% compound interest on $12,000 over 7 years?',
    ],
    defaultEnabled: true,
    toolName: 'calculate_expression',
  },
  {
    id: 'weather-pulse',
    name: 'Live Weather',
    shortHandle: 'weather',
    description:
      'Check current temperature, humidity, wind, conditions, and 3-day forecasts for any city worldwide.',
    category: 'productivity',
    iconName: 'CloudSun',
    connectorType: 'builtin',
    developer: 'Open-Meteo',
    version: '1.0',
    capabilities: ['Current conditions', '3-day forecast'],
    examplePrompts: [
      'What is the weather in Tokyo right now?',
      'Check the 3-day forecast for London and Paris',
    ],
    defaultEnabled: true,
    toolName: 'weather_forecast',
  },
  {
    id: 'currency-fx',
    name: 'Currency & Units',
    shortHandle: 'fx',
    description:
      'Convert global currencies using live foreign exchange rates plus exact metric and imperial unit conversions.',
    category: 'productivity',
    iconName: 'Coins',
    connectorType: 'builtin',
    developer: 'Frankfurter',
    version: '1.0',
    capabilities: ['Live FX rates', 'Unit conversions'],
    examplePrompts: [
      'Convert 250 USD to EUR, GBP, and JPY',
      'Convert 185 pounds to kilograms and 6 feet to meters',
    ],
    defaultEnabled: true,
    toolName: 'currency_and_units',
  },
  {
    id: 'time-world',
    name: 'World Clock & Dates',
    shortHandle: 'time',
    description:
      'Get exact DST-aware current times in any timezone, convert meeting times, and compute date differences.',
    category: 'productivity',
    iconName: 'Clock',
    connectorType: 'builtin',
    developer: 'Karla Core',
    version: '1.0',
    capabilities: ['Timezone lookup', 'Date arithmetic'],
    examplePrompts: [
      'What time is it right now in New York, London, and Mumbai?',
      'How many days are between 2026-01-15 and 2026-12-31?',
    ],
    defaultEnabled: true,
    toolName: 'world_time_and_date',
  },
  {
    id: 'github-explorer',
    name: 'GitHub Explorer',
    shortHandle: 'github',
    description:
      'Search public GitHub repositories and inspect stars, forks, license, open issues, and latest updates.',
    category: 'developer',
    iconName: 'Github',
    connectorType: 'builtin',
    developer: 'GitHub',
    version: '1.0',
    capabilities: ['Repo search', 'Repository stats'],
    examplePrompts: [
      'Search GitHub for fast TypeScript web frameworks',
      'Inspect the facebook/react repository stats',
    ],
    defaultEnabled: false,
    toolName: 'github_lookup',
  },
  {
    id: 'hacker-news',
    name: 'Hacker News',
    shortHandle: 'hn',
    description:
      'Browse trending developer discussions, startup launches, and top stories from Hacker News.',
    category: 'developer',
    iconName: 'Newspaper',
    connectorType: 'builtin',
    developer: 'Algolia HN',
    version: '1.0',
    capabilities: ['Trending stories', 'Discussion links'],
    examplePrompts: [
      'Show top Hacker News stories about AI agents',
      'What is trending on @hn today?',
    ],
    defaultEnabled: false,
    toolName: 'hacker_news_search',
  },
  {
    id: 'dictionary-ref',
    name: 'Dictionary',
    shortHandle: 'dict',
    description:
      'Look up precise word definitions, parts of speech, phonetic pronunciations, synonyms, and usage examples.',
    category: 'developer',
    iconName: 'BookText',
    connectorType: 'builtin',
    developer: 'Dictionary API',
    version: '1.0',
    capabilities: ['Definitions', 'Synonyms & usage'],
    examplePrompts: [
      'Define "ephemeral" with examples and synonyms',
      'Look up "serendipity" using @dict',
    ],
    defaultEnabled: false,
    toolName: 'dictionary_lookup',
  },
  {
    id: 'json-inspector',
    name: 'JSON & Data Inspector',
    shortHandle: 'json',
    description:
      'Validate JSON payloads, infer schemas, compute nested stats, extract paths, and format structured data.',
    category: 'data',
    iconName: 'Braces',
    connectorType: 'builtin',
    developer: 'Karla Core',
    version: '1.0',
    capabilities: ['Schema inference', 'Path extraction'],
    examplePrompts: [
      'Inspect this JSON and summarize its schema: {"user":{"id":1,"roles":["admin"],"active":true}}',
    ],
    defaultEnabled: false,
    toolName: 'json_data_inspector',
  },
];

export function getDefaultPluginState(): PluginStateMap {
  const map: PluginStateMap = {};
  for (const plugin of BUILTIN_PLUGINS) {
    map[plugin.id] = {
      enabled: plugin.defaultEnabled,
      permissionMode: 'auto',
    };
  }
  return map;
}

export function getStoredPluginState(): PluginStateMap {
  const defaults = getDefaultPluginState();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PLUGIN_STATE);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as PluginStateMap;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function savePluginState(state: PluginStateMap): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PLUGIN_STATE, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save plugin state:', e);
  }
}

export function getStoredCustomPlugins(): PluginDefinition[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_PLUGINS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPlugins(plugins: PluginDefinition[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_PLUGINS, JSON.stringify(plugins));
  } catch (e) {
    console.error('Failed to save custom plugins:', e);
  }
}

export function getStoredPluginActivity(): PluginActivityEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PLUGIN_ACTIVITY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 60) : [];
  } catch {
    return [];
  }
}

export function savePluginActivity(entries: PluginActivityEntry[]): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.PLUGIN_ACTIVITY,
      JSON.stringify(entries.slice(0, 60))
    );
  } catch (e) {
    console.error('Failed to save plugin activity:', e);
  }
}

export function sanitizeHandle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
}

export function parsePluginManifestImport(jsonText: string): PluginDefinition {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Manifest must be a valid JSON object.');
  }
  const name = String(parsed.name || parsed.name_for_human || '').trim();
  const description = String(
    parsed.description || parsed.description_for_human || ''
  ).trim();
  if (!name || !description) {
    throw new Error('Manifest requires both "name" and "description" fields.');
  }

  const rawHandle = String(
    parsed.shortHandle || parsed.name_for_model || name
  ).trim();
  const handle = sanitizeHandle(rawHandle) || 'custom-tool';
  const id = `custom-${handle}-${Date.now().toString(36)}`;

  const endpointUrl =
    parsed.httpConfig?.endpointUrl || parsed.endpointUrl || parsed.url || '';
  const isHttp = typeof endpointUrl === 'string' && endpointUrl.trim().length > 0;

  if (isHttp) {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(endpointUrl.trim());
    } catch {
      throw new Error('Endpoint URL in manifest must be a valid http/https URL.');
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('Endpoint URL must start with http:// or https://.');
    }
  }

  return {
    id,
    name: name.slice(0, 48),
    shortHandle: handle,
    description: description.slice(0, 200),
    category: 'custom',
    iconName: isHttp ? 'Webhook' : 'Sparkles',
    connectorType: isHttp ? 'http_action' : 'skill',
    developer: String(parsed.developer || 'Custom Import').slice(0, 40),
    version: String(parsed.version || '1.0').slice(0, 12),
    capabilities: isHttp ? ['Custom HTTP action', 'Imported manifest'] : ['Custom skill instructions'],
    examplePrompts: Array.isArray(parsed.examplePrompts)
      ? parsed.examplePrompts.slice(0, 3).map((p: unknown) => String(p))
      : [`Use @${handle} to help me with a task`],
    defaultEnabled: true,
    toolName: isHttp ? `custom_${handle.replace(/-/g, '_')}` : undefined,
    skillInstruction:
      typeof parsed.skillInstruction === 'string'
        ? parsed.skillInstruction.slice(0, 2000)
        : typeof parsed.instructions === 'string'
        ? parsed.instructions.slice(0, 2000)
        : undefined,
    httpConfig: isHttp
      ? {
          method: parsed.httpConfig?.method === 'POST' || parsed.method === 'POST' ? 'POST' : 'GET',
          endpointUrl: endpointUrl.trim(),
          queryParam: String(parsed.httpConfig?.queryParam || parsed.queryParam || 'q').slice(0, 40),
          headers: Array.isArray(parsed.httpConfig?.headers)
            ? parsed.httpConfig.headers
                .filter((h: any) => h?.key && typeof h.key === 'string')
                .slice(0, 8)
                .map((h: any) => ({ key: String(h.key).slice(0, 64), value: String(h.value || '').slice(0, 512) }))
            : [],
          bodyTemplate:
            typeof parsed.httpConfig?.bodyTemplate === 'string'
              ? parsed.httpConfig.bodyTemplate.slice(0, 2000)
              : undefined,
        }
      : undefined,
    isCustom: true,
  };
}
