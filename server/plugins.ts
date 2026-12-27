import dns from 'dns/promises';
import net from 'net';
import { Type, type FunctionDeclaration } from '@google/genai';

export interface CustomPluginPayload {
  id: string;
  name: string;
  shortHandle: string;
  description: string;
  connectorType: 'skill' | 'http_action';
  toolName?: string;
  skillInstruction?: string;
  httpConfig?: {
    method: 'GET' | 'POST';
    endpointUrl: string;
    queryParam?: string;
    headers?: Array<{ key: string; value: string }>;
    bodyTemplate?: string;
  };
}

export interface PluginExecutionResult {
  ok: boolean;
  pluginId: string;
  pluginName: string;
  toolName: string;
  summary: string;
  data?: unknown;
  sourceUrl?: string;
  durationMs: number;
  error?: string;
}

const MAX_FETCH_BYTES = 120_000;
const FETCH_TIMEOUT_MS = 8_000;

function isPrivateIpAddress(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (
      normalized === '::1' ||
      normalized === '::' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80') ||
      normalized.startsWith('ff')
    ) {
      return true;
    }
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice(7);
      if (net.isIPv4(mapped)) return isPrivateIpAddress(mapped);
    }
    return false;
  }

  return true;
}

export async function validateExternalUrl(rawUrl: string): Promise<URL> {
  if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.length > 2048) {
    throw new Error('Please provide a valid http:// or https:// URL.');
  }
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are not allowed.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Private or local network hosts cannot be accessed.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateIpAddress(hostname)) {
      throw new Error('Private or loopback IP addresses cannot be accessed.');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error(`Could not resolve host "${hostname}".`);
  }
  for (const record of records) {
    if (isPrivateIpAddress(record.address)) {
      throw new Error('Target host resolves to a restricted private IP address.');
    }
  }
  return parsed;
}

async function readBoundedText(response: Response, limit = MAX_FETCH_BYTES): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    const text = await response.text();
    return text.slice(0, limit);
  }
  const decoder = new TextDecoder();
  let result = '';
  while (result.length < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    result += decoder.decode(value, { stream: true });
  }
  reader.cancel().catch(() => undefined);
  return result.slice(0, limit);
}

async function safeExternalFetch(
  rawUrl: string,
  options?: {
    method?: 'GET' | 'POST';
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  }
): Promise<{ status: number; contentType: string; text: string; finalUrl: string }> {
  const validated = await validateExternalUrl(rawUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs || FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(validated.toString(), {
      method: options?.method || 'GET',
      headers: {
        'User-Agent': 'Karla-Assistant/1.0 (+https://karla.app)',
        Accept: 'application/json, text/plain, text/html, application/xml, */*',
        ...(options?.headers || {}),
      },
      body: options?.method === 'POST' ? options.body : undefined,
      redirect: 'manual',
      signal: controller.signal,
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (location) {
        const redirectTarget = new URL(location, validated).toString();
        const checkedRedirect = await validateExternalUrl(redirectTarget);
        const followRes = await fetch(checkedRedirect.toString(), {
          method: options?.method || 'GET',
          headers: {
            'User-Agent': 'Karla-Assistant/1.0',
            ...(options?.headers || {}),
          },
          redirect: 'error',
          signal: controller.signal,
        });
        const text = await readBoundedText(followRes);
        return {
          status: followRes.status,
          contentType: followRes.headers.get('content-type') || '',
          text,
          finalUrl: checkedRedirect.toString(),
        };
      }
    }

    const text = await readBoundedText(res);
    return {
      status: res.status,
      contentType: res.headers.get('content-type') || '',
      text,
      finalUrl: validated.toString(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

// ==========================================
// Safe Recursive-Descent Math Evaluator
// ==========================================
type MathToken =
  | { type: 'num'; value: number }
  | { type: 'op'; value: string }
  | { type: 'ident'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

function tokenizeMath(input: string): MathToken[] {
  const tokens: MathToken[] = [];
  let i = 0;
  const s = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi');

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9._]/.test(s[i])) {
        if (s[i] !== '_') numStr += s[i];
        i++;
      }
      if (i < s.length && (s[i] === 'e' || s[i] === 'E')) {
        let exp = s[i++];
        if (s[i] === '+' || s[i] === '-') exp += s[i++];
        while (i < s.length && /[0-9]/.test(s[i])) exp += s[i++];
        numStr += exp;
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) throw new Error(`Invalid number: ${numStr}`);
      tokens.push({ type: 'num', value });
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if ('+-*/^%!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        ident += s[i++];
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in expression.`);
  }
  return tokens;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error('Factorial requires an integer between 0 and 170.');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function evaluateMathExpression(expr: string): number {
  const cleaned = expr.trim().replace(/,/g, '');
  if (!cleaned || cleaned.length > 300) {
    throw new Error('Expression must be between 1 and 300 characters.');
  }
  const tokens = tokenizeMath(cleaned);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpression = (): number => {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek() as any).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek() as any).value.match(/^[*\/%]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parseUnary();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero.');
        left /= right;
      } else {
        left %= right;
      }
    }
    return left;
  };

  const parseUnary = (): number => {
    if (peek()?.type === 'op' && (peek() as any).value === '+') {
      consume();
      return parseUnary();
    }
    if (peek()?.type === 'op' && (peek() as any).value === '-') {
      consume();
      return -parseUnary();
    }
    return parsePower();
  };

  const parsePower = (): number => {
    let base = parsePostfix();
    if (peek()?.type === 'op' && (peek() as any).value === '^') {
      consume();
      const exp = parseUnary();
      base = Math.pow(base, exp);
    }
    return base;
  };

  const parsePostfix = (): number => {
    let val = parsePrimary();
    while (peek()?.type === 'op' && (peek() as any).value === '!') {
      consume();
      val = factorial(val);
    }
    return val;
  };

  const callFunc = (name: string, args: number[]): number => {
    switch (name) {
      case 'sqrt': return Math.sqrt(args[0]);
      case 'cbrt': return Math.cbrt(args[0]);
      case 'abs': return Math.abs(args[0]);
      case 'round': return Math.round(args[0]);
      case 'floor': return Math.floor(args[0]);
      case 'ceil': return Math.ceil(args[0]);
      case 'sin': return Math.sin(args[0]);
      case 'cos': return Math.cos(args[0]);
      case 'tan': return Math.tan(args[0]);
      case 'asin': return Math.asin(args[0]);
      case 'acos': return Math.acos(args[0]);
      case 'atan': return Math.atan(args[0]);
      case 'sinh': return Math.sinh(args[0]);
      case 'cosh': return Math.cosh(args[0]);
      case 'tanh': return Math.tanh(args[0]);
      case 'log':
      case 'log10': return Math.log10(args[0]);
      case 'log2': return Math.log2(args[0]);
      case 'ln': return Math.log(args[0]);
      case 'exp': return Math.exp(args[0]);
      case 'pow': return Math.pow(args[0], args[1]);
      case 'min': return Math.min(...args);
      case 'max': return Math.max(...args);
      default:
        throw new Error(`Unsupported function "${name}".`);
    }
  };

  const parsePrimary = (): number => {
    const tok = consume();
    if (!tok) throw new Error('Unexpected end of expression.');
    if (tok.type === 'num') return tok.value;
    if (tok.type === 'paren' && tok.value === '(') {
      const val = parseExpression();
      const close = consume();
      if (!close || close.type !== 'paren' || close.value !== ')') {
        throw new Error('Missing closing parenthesis.');
      }
      return val;
    }
    if (tok.type === 'ident') {
      if (tok.value === 'pi') return Math.PI;
      if (tok.value === 'e') return Math.E;
      if (tok.value === 'tau') return Math.PI * 2;
      if (peek()?.type === 'paren' && (peek() as any).value === '(') {
        consume();
        const args: number[] = [];
        if (!(peek()?.type === 'paren' && (peek() as any).value === ')')) {
          args.push(parseExpression());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpression());
          }
        }
        const close = consume();
        if (!close || close.type !== 'paren' || close.value !== ')') {
          throw new Error(`Missing closing parenthesis in ${tok.value}().`);
        }
        return callFunc(tok.value, args);
      }
      throw new Error(`Unknown identifier "${tok.value}".`);
    }
    throw new Error('Invalid expression syntax.');
  };

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in expression.');
  }
  if (!Number.isFinite(result)) {
    throw new Error('Result is not a finite number.');
  }
  return result;
}

// ==========================================
// Unit Conversion Table
// ==========================================
const UNIT_FACTORS: Record<string, { group: string; toBase: number }> = {
  m: { group: 'length', toBase: 1 },
  meter: { group: 'length', toBase: 1 },
  meters: { group: 'length', toBase: 1 },
  km: { group: 'length', toBase: 1000 },
  cm: { group: 'length', toBase: 0.01 },
  mm: { group: 'length', toBase: 0.001 },
  in: { group: 'length', toBase: 0.0254 },
  inch: { group: 'length', toBase: 0.0254 },
  inches: { group: 'length', toBase: 0.0254 },
  ft: { group: 'length', toBase: 0.3048 },
  foot: { group: 'length', toBase: 0.3048 },
  feet: { group: 'length', toBase: 0.3048 },
  yd: { group: 'length', toBase: 0.9144 },
  mi: { group: 'length', toBase: 1609.344 },
  mile: { group: 'length', toBase: 1609.344 },
  miles: { group: 'length', toBase: 1609.344 },
  kg: { group: 'weight', toBase: 1 },
  g: { group: 'weight', toBase: 0.001 },
  mg: { group: 'weight', toBase: 0.000001 },
  lb: { group: 'weight', toBase: 0.45359237 },
  lbs: { group: 'weight', toBase: 0.45359237 },
  pound: { group: 'weight', toBase: 0.45359237 },
  pounds: { group: 'weight', toBase: 0.45359237 },
  oz: { group: 'weight', toBase: 0.028349523125 },
  ton: { group: 'weight', toBase: 1000 },
  l: { group: 'volume', toBase: 1 },
  ml: { group: 'volume', toBase: 0.001 },
  gal: { group: 'volume', toBase: 3.785411784 },
  cup: { group: 'volume', toBase: 0.2365882365 },
  'm/s': { group: 'speed', toBase: 1 },
  'km/h': { group: 'speed', toBase: 1 / 3.6 },
  kph: { group: 'speed', toBase: 1 / 3.6 },
  mph: { group: 'speed', toBase: 0.44704 },
  knot: { group: 'speed', toBase: 0.514444 },
  b: { group: 'data', toBase: 1 },
  kb: { group: 'data', toBase: 1024 },
  mb: { group: 'data', toBase: 1024 ** 2 },
  gb: { group: 'data', toBase: 1024 ** 3 },
  tb: { group: 'data', toBase: 1024 ** 4 },
};

function convertUnits(value: number, from: string, to: string): { result: number; group: string } | null {
  const f = from.toLowerCase().trim();
  const t = to.toLowerCase().trim();

  // Temperature special handling
  const isTemp = (u: string) => ['c', 'celsius', 'f', 'fahrenheit', 'k', 'kelvin'].includes(u);
  if (isTemp(f) && isTemp(t)) {
    const norm = (u: string) => u[0];
    let celsius = value;
    if (norm(f) === 'f') celsius = (value - 32) * (5 / 9);
    else if (norm(f) === 'k') celsius = value - 273.15;

    let out = celsius;
    if (norm(t) === 'f') out = celsius * (9 / 5) + 32;
    else if (norm(t) === 'k') out = celsius + 273.15;
    return { result: Number(out.toFixed(4)), group: 'temperature' };
  }

  const fDef = UNIT_FACTORS[f];
  const tDef = UNIT_FACTORS[t];
  if (fDef && tDef && fDef.group === tDef.group) {
    const base = value * fDef.toBase;
    return { result: Number((base / tDef.toBase).toFixed(6)), group: fDef.group };
  }
  return null;
}

function inferJsonSchema(val: unknown, depth = 0): { schema: unknown; keys: number; maxDepth: number } {
  if (val === null) return { schema: 'null', keys: 0, maxDepth: depth };
  if (Array.isArray(val)) {
    const sample = val.length > 0 ? inferJsonSchema(val[0], depth + 1) : { schema: 'unknown', keys: 0, maxDepth: depth };
    return {
      schema: { type: 'array', length: val.length, itemType: sample.schema },
      keys: sample.keys,
      maxDepth: Math.max(depth, sample.maxDepth),
    };
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    let totalKeys = entries.length;
    let maxD = depth;
    const properties: Record<string, unknown> = {};
    for (const [k, v] of entries.slice(0, 30)) {
      const child = inferJsonSchema(v, depth + 1);
      properties[k] = child.schema;
      totalKeys += child.keys;
      maxD = Math.max(maxD, child.maxDepth);
    }
    return { schema: { type: 'object', properties }, keys: totalKeys, maxDepth: maxD };
  }
  return { schema: typeof val, keys: 0, maxDepth: depth };
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function extractReadableTextFromHtml(html: string): { title: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim()) : '';
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<\/?(p|div|br|li|h[1-6]|tr|section|article)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  const text = decodeHtmlEntities(stripped)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 7000);
  return { title, text };
}

function extractXmlTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? decodeHtmlEntities(match[1].replace(/\s+/g, ' ').trim()) : '';
}

// ==========================================
// Built-in Plugin Metadata Lookup
// ==========================================
const BUILTIN_PLUGIN_META: Record<string, { pluginId: string; pluginName: string }> = {
  wikipedia_lookup: { pluginId: 'wikipedia', pluginName: 'Wikipedia' },
  arxiv_search: { pluginId: 'arxiv-scholar', pluginName: 'arXiv Research' },
  calculate_expression: { pluginId: 'calculator', pluginName: 'Precision Calculator' },
  weather_forecast: { pluginId: 'weather-pulse', pluginName: 'Live Weather' },
  currency_and_units: { pluginId: 'currency-fx', pluginName: 'Currency & Units' },
  world_time_and_date: { pluginId: 'time-world', pluginName: 'World Clock & Dates' },
  github_lookup: { pluginId: 'github-explorer', pluginName: 'GitHub Explorer' },
  hacker_news_search: { pluginId: 'hacker-news', pluginName: 'Hacker News' },
  dictionary_lookup: { pluginId: 'dictionary-ref', pluginName: 'Dictionary' },
  json_data_inspector: { pluginId: 'json-inspector', pluginName: 'JSON & Data Inspector' },
  fetch_web_page: { pluginId: 'url-reader', pluginName: 'Web Page Reader' },
};

const BUILTIN_DECLARATIONS: Record<string, FunctionDeclaration> = {
  'wikipedia': {
    name: 'wikipedia_lookup',
    description: 'Search Wikipedia and return a verified article summary, extract, and URL for facts, people, science, or history.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Topic, person, concept, or article title to look up.' },
      },
      required: ['query'],
    },
  },
  'arxiv-scholar': {
    name: 'arxiv_search',
    description: 'Search academic research papers and preprints on arXiv.org.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Research topic, method, or author keywords.' },
        maxResults: { type: Type.NUMBER, description: 'Number of papers to return (1-6). Defaults to 4.' },
      },
      required: ['query'],
    },
  },
  'calculator': {
    name: 'calculate_expression',
    description: 'Evaluate a mathematical expression with exact precision. Supports +, -, *, /, %, ^, !, parentheses, sqrt, abs, sin, cos, tan, log, ln, exp, min, max, pi, e.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        expression: { type: Type.STRING, description: 'Math expression to evaluate, e.g. "(1250 * 1.18)^2 / sqrt(144)".' },
      },
      required: ['expression'],
    },
  },
  'weather-pulse': {
    name: 'weather_forecast',
    description: 'Fetch live current weather and 3-day forecast for any city worldwide via Open-Meteo.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        location: { type: Type.STRING, description: 'City name, e.g. "Tokyo" or "San Francisco, CA".' },
      },
      required: ['location'],
    },
  },
  'currency-fx': {
    name: 'currency_and_units',
    description: 'Convert currencies using live exchange rates (e.g. USD to EUR, INR, JPY) OR convert physical units (length, weight, temperature, speed, volume, data).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        amount: { type: Type.NUMBER, description: 'Numeric value to convert.' },
        from: { type: Type.STRING, description: 'Source currency code (e.g. USD) or unit (e.g. lb, mi, c, gb).' },
        to: { type: Type.STRING, description: 'Target currency code (e.g. EUR) or unit (e.g. kg, km, f, mb).' },
      },
      required: ['amount', 'from', 'to'],
    },
  },
  'time-world': {
    name: 'world_time_and_date',
    description: 'Get the exact current time in an IANA timezone or calculate the number of days between two YYYY-MM-DD dates.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        timezone: { type: Type.STRING, description: 'Optional IANA timezone, e.g. "America/New_York", "Europe/London", "Asia/Kolkata", "Asia/Tokyo".' },
        startDate: { type: Type.STRING, description: 'Optional start date (YYYY-MM-DD) for date difference.' },
        endDate: { type: Type.STRING, description: 'Optional end date (YYYY-MM-DD) for date difference.' },
      },
    },
  },
  'github-explorer': {
    name: 'github_lookup',
    description: 'Search public GitHub repositories or inspect a specific repository formatted as owner/repo.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Search keywords (e.g. "fast typescript framework") or "owner/repo" (e.g. "facebook/react").' },
      },
      required: ['query'],
    },
  },
  'hacker-news': {
    name: 'hacker_news_search',
    description: 'Search Hacker News for trending tech discussions, stories, points, and links.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Topic keyword to search on Hacker News, or empty for front page.' },
        maxResults: { type: Type.NUMBER, description: 'Number of stories (1-8). Defaults to 5.' },
      },
      required: ['query'],
    },
  },
  'dictionary-ref': {
    name: 'dictionary_lookup',
    description: 'Look up dictionary definitions, pronunciation, synonyms, and usage examples for an English word.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        word: { type: Type.STRING, description: 'Single English word to define.' },
      },
      required: ['word'],
    },
  },
  'json-inspector': {
    name: 'json_data_inspector',
    description: 'Validate JSON, infer its schema, count keys/depth, and optionally extract a dot-separated path.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        jsonText: { type: Type.STRING, description: 'Raw JSON string to validate and inspect.' },
        path: { type: Type.STRING, description: 'Optional dot-path to extract, e.g. "user.roles.0".' },
      },
      required: ['jsonText'],
    },
  },
  'url-reader': {
    name: 'fetch_web_page',
    description: 'Fetch and extract readable text from a public http/https webpage URL.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: 'Full public http:// or https:// URL to read.' },
      },
      required: ['url'],
    },
  },
};

export function buildPluginFunctionDeclarations(
  enabledPluginIds: string[],
  customPlugins: CustomPluginPayload[]
): {
  declarations: FunctionDeclaration[];
  toolToMeta: Map<string, { pluginId: string; pluginName: string; customPlugin?: CustomPluginPayload }>;
} {
  const enabledSet = new Set(enabledPluginIds);
  const declarations: FunctionDeclaration[] = [];
  const toolToMeta = new Map<
    string,
    { pluginId: string; pluginName: string; customPlugin?: CustomPluginPayload }
  >();

  for (const [pluginId, decl] of Object.entries(BUILTIN_DECLARATIONS)) {
    if (enabledSet.has(pluginId)) {
      declarations.push(decl);
      const meta = BUILTIN_PLUGIN_META[decl.name!];
      if (meta) toolToMeta.set(decl.name!, meta);
    }
  }

  for (const cp of customPlugins) {
    if (!enabledSet.has(cp.id) || cp.connectorType !== 'http_action' || !cp.httpConfig?.endpointUrl) {
      continue;
    }
    const safeName = (cp.toolName || `custom_${cp.shortHandle}`)
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .slice(0, 60);
    declarations.push({
      name: safeName,
      description: `${cp.name}: ${cp.description}`.slice(0, 500),
      parameters: {
        type: Type.OBJECT,
        properties: {
          query: {
            type: Type.STRING,
            description: 'Input text, query parameter, or JSON payload for this custom connector action.',
          },
        },
        required: ['query'],
      },
    });
    toolToMeta.set(safeName, {
      pluginId: cp.id,
      pluginName: cp.name,
      customPlugin: cp,
    });
  }

  return { declarations, toolToMeta };
}

export async function executePluginTool(
  toolName: string,
  args: Record<string, unknown>,
  customPlugin?: CustomPluginPayload
): Promise<PluginExecutionResult> {
  const started = Date.now();
  const meta = customPlugin
    ? { pluginId: customPlugin.id, pluginName: customPlugin.name }
    : BUILTIN_PLUGIN_META[toolName] || { pluginId: toolName, pluginName: toolName };

  try {
    if (customPlugin && customPlugin.connectorType === 'http_action' && customPlugin.httpConfig) {
      const cfg = customPlugin.httpConfig;
      const queryValue = String(args.query ?? '');
      const headerMap: Record<string, string> = {};
      if (Array.isArray(cfg.headers)) {
        for (const h of cfg.headers) {
          if (h?.key && typeof h.key === 'string') {
            headerMap[h.key.trim()] = String(h.value || '');
          }
        }
      }

      let targetUrl = cfg.endpointUrl;
      let body: string | undefined;

      if (cfg.method === 'GET') {
        const u = await validateExternalUrl(targetUrl);
        if (cfg.queryParam && queryValue) {
          u.searchParams.set(cfg.queryParam, queryValue);
        }
        targetUrl = u.toString();
      } else {
        if (!Object.keys(headerMap).some((k) => k.toLowerCase() === 'content-type')) {
          headerMap['Content-Type'] = 'application/json';
        }
        if (cfg.bodyTemplate && cfg.bodyTemplate.includes('{{query}}')) {
          body = cfg.bodyTemplate.replace(/\{\{query\}\}/g, JSON.stringify(queryValue).slice(1, -1));
        } else {
          body = JSON.stringify({ query: queryValue });
        }
      }

      const res = await safeExternalFetch(targetUrl, {
        method: cfg.method,
        headers: headerMap,
        body,
      });

      let parsedData: unknown = res.text.slice(0, 4000);
      if (res.contentType.includes('application/json')) {
        try {
          parsedData = JSON.parse(res.text);
        } catch {
          // keep text
        }
      }

      return {
        ok: res.status >= 200 && res.status < 300,
        pluginId: meta.pluginId,
        pluginName: meta.pluginName,
        toolName,
        summary: `HTTP ${res.status} from ${new URL(res.finalUrl).hostname}`,
        data: parsedData,
        sourceUrl: res.finalUrl,
        durationMs: Date.now() - started,
        error: res.status >= 400 ? `Connector returned HTTP ${res.status}` : undefined,
      };
    }

    switch (toolName) {
      case 'calculate_expression': {
        const expression = String(args.expression || '');
        const value = evaluateMathExpression(expression);
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `${expression} = ${Number(value.toPrecision(12))}`,
          data: { expression, result: value, formatted: Number(value.toPrecision(12)).toString() },
          durationMs: Date.now() - started,
        };
      }

      case 'wikipedia_lookup': {
        const query = String(args.query || '').trim();
        if (!query) throw new Error('Missing Wikipedia search query.');
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          query
        )}&format=json&srlimit=3`;
        const searchRes = await safeExternalFetch(searchUrl);
        const searchJson = JSON.parse(searchRes.text);
        const top = searchJson?.query?.search?.[0];
        if (!top?.title) {
          return {
            ok: true,
            pluginId: meta.pluginId,
            pluginName: meta.pluginName,
            toolName,
            summary: `No Wikipedia article found for "${query}".`,
            data: { results: [] },
            durationMs: Date.now() - started,
          };
        }
        const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
          top.title.replace(/ /g, '_')
        )}`;
        const sumRes = await safeExternalFetch(summaryUrl);
        const sumJson = JSON.parse(sumRes.text);
        const pageUrl =
          sumJson?.content_urls?.desktop?.page ||
          `https://en.wikipedia.org/wiki/${encodeURIComponent(top.title.replace(/ /g, '_'))}`;
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `Found "${sumJson.title || top.title}"`,
          sourceUrl: pageUrl,
          data: {
            title: sumJson.title || top.title,
            description: sumJson.description || '',
            extract: sumJson.extract || '',
            url: pageUrl,
            relatedTitles: (searchJson?.query?.search || []).slice(1).map((r: any) => r.title),
          },
          durationMs: Date.now() - started,
        };
      }

      case 'arxiv_search': {
        const query = String(args.query || '').trim();
        const max = Math.min(Math.max(Number(args.maxResults) || 4, 1), 6);
        const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(
          query
        )}&start=0&max_results=${max}&sortBy=relevance`;
        const res = await safeExternalFetch(url);
        const entries = res.text.split('<entry>').slice(1).map((chunk) => {
          const title = extractXmlTag(chunk, 'title');
          const summary = extractXmlTag(chunk, 'summary').slice(0, 450);
          const published = extractXmlTag(chunk, 'published').slice(0, 10);
          const link = extractXmlTag(chunk, 'id');
          const authors = [...chunk.matchAll(/<name>([\s\S]*?)<\/name>/gi)]
            .slice(0, 4)
            .map((m) => m[1].trim());
          return { title, authors, published, summary, url: link };
        });
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `Retrieved ${entries.length} paper${entries.length === 1 ? '' : 's'} for "${query}"`,
          sourceUrl: entries[0]?.url || `https://arxiv.org/search/?query=${encodeURIComponent(query)}&searchtype=all`,
          data: { papers: entries },
          durationMs: Date.now() - started,
        };
      }

      case 'weather_forecast': {
        const location = String(args.location || '').trim();
        if (!location) throw new Error('Missing location for weather lookup.');
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          location
        )}&count=1&language=en&format=json`;
        const geoRes = await safeExternalFetch(geoUrl);
        const geoData = JSON.parse(geoRes.text);
        const place = geoData?.results?.[0];
        if (!place) {
          return {
            ok: false,
            pluginId: meta.pluginId,
            pluginName: meta.pluginName,
            toolName,
            summary: `Could not find location "${location}".`,
            error: `Location "${location}" not found.`,
            durationMs: Date.now() - started,
          };
        }
        const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto`;
        const fcRes = await safeExternalFetch(forecastUrl);
        const fcData = JSON.parse(fcRes.text);
        const label = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
        const tempC = fcData?.current?.temperature_2m;
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `${label}: ${tempC}°C (${Math.round((tempC * 9) / 5 + 32)}°F)`,
          sourceUrl: 'https://open-meteo.com/',
          data: {
            location: label,
            timezone: fcData.timezone,
            current: fcData.current,
            daily: fcData.daily,
          },
          durationMs: Date.now() - started,
        };
      }

      case 'currency_and_units': {
        const amount = Number(args.amount);
        const from = String(args.from || '').trim();
        const to = String(args.to || '').trim();
        if (!Number.isFinite(amount) || !from || !to) {
          throw new Error('Provide valid amount, from, and to parameters.');
        }

        const unitConv = convertUnits(amount, from, to);
        if (unitConv) {
          return {
            ok: true,
            pluginId: meta.pluginId,
            pluginName: meta.pluginName,
            toolName,
            summary: `${amount} ${from} = ${unitConv.result} ${to}`,
            data: { type: 'unit', group: unitConv.group, amount, from, to, result: unitConv.result },
            durationMs: Date.now() - started,
          };
        }

        const fromCur = from.toUpperCase();
        const toCur = to.toUpperCase();
        const fxUrl = `https://api.frankfurter.app/latest?amount=${encodeURIComponent(
          String(amount)
        )}&from=${encodeURIComponent(fromCur)}&to=${encodeURIComponent(toCur)}`;
        const fxRes = await safeExternalFetch(fxUrl);
        if (fxRes.status >= 400) {
          throw new Error(`Unsupported currency or unit pair (${from} → ${to}).`);
        }
        const fxJson = JSON.parse(fxRes.text);
        const converted = fxJson?.rates?.[toCur];
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `${amount} ${fromCur} = ${converted} ${toCur} (${fxJson.date})`,
          sourceUrl: 'https://www.frankfurter.app/',
          data: { type: 'currency', amount, from: fromCur, to: toCur, result: converted, date: fxJson.date },
          durationMs: Date.now() - started,
        };
      }

      case 'world_time_and_date': {
        const now = new Date();
        const tz = typeof args.timezone === 'string' && args.timezone.trim() ? args.timezone.trim() : '';
        const startDate = typeof args.startDate === 'string' ? args.startDate.trim() : '';
        const endDate = typeof args.endDate === 'string' ? args.endDate.trim() : '';

        if (startDate && endDate) {
          const d1 = new Date(`${startDate}T00:00:00Z`);
          const d2 = new Date(`${endDate}T00:00:00Z`);
          if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) {
            throw new Error('Dates must use YYYY-MM-DD format.');
          }
          const diffDays = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
          return {
            ok: true,
            pluginId: meta.pluginId,
            pluginName: meta.pluginName,
            toolName,
            summary: `${Math.abs(diffDays)} days between ${startDate} and ${endDate}`,
            data: { startDate, endDate, diffDays, weeks: Number((Math.abs(diffDays) / 7).toFixed(2)) },
            durationMs: Date.now() - started,
          };
        }

        if (tz) {
          const formatted = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            dateStyle: 'full',
            timeStyle: 'long',
          }).format(now);
          return {
            ok: true,
            pluginId: meta.pluginId,
            pluginName: meta.pluginName,
            toolName,
            summary: `${tz}: ${formatted}`,
            data: { timezone: tz, localTime: formatted, utcIso: now.toISOString() },
            durationMs: Date.now() - started,
          };
        }

        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `UTC: ${now.toUTCString()}`,
          data: { utcIso: now.toISOString(), utcReadable: now.toUTCString() },
          durationMs: Date.now() - started,
        };
      }

      case 'github_lookup': {
        const query = String(args.query || '').trim();
        if (!query) throw new Error('Missing GitHub query or owner/repo.');
        const isRepoPath = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(query);
        const headers = { Accept: 'application/vnd.github+json' };

        if (isRepoPath) {
          const res = await safeExternalFetch(`https://api.github.com/repos/${query}`, { headers });
          if (res.status >= 400) throw new Error(`Repository "${query}" not found on GitHub.`);
          const r = JSON.parse(res.text);
          return {
            ok: true,
            pluginId: meta.pluginId,
            pluginName: meta.pluginName,
            toolName,
            summary: `${r.full_name} · ${r.stargazers_count?.toLocaleString()} stars`,
            sourceUrl: r.html_url,
            data: {
              fullName: r.full_name,
              description: r.description,
              stars: r.stargazers_count,
              forks: r.forks_count,
              openIssues: r.open_issues_count,
              language: r.language,
              license: r.license?.name || null,
              updatedAt: r.updated_at,
              url: r.html_url,
            },
            durationMs: Date.now() - started,
          };
        }

        const res = await safeExternalFetch(
          `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&per_page=5`,
          { headers }
        );
        const json = JSON.parse(res.text);
        const items = (json.items || []).slice(0, 5).map((r: any) => ({
          fullName: r.full_name,
          description: r.description,
          stars: r.stargazers_count,
          language: r.language,
          url: r.html_url,
        }));
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `Found ${items.length} GitHub repositories for "${query}"`,
          sourceUrl: items[0]?.url || `https://github.com/search?q=${encodeURIComponent(query)}`,
          data: { repositories: items },
          durationMs: Date.now() - started,
        };
      }

      case 'hacker_news_search': {
        const query = String(args.query || '').trim();
        const max = Math.min(Math.max(Number(args.maxResults) || 5, 1), 8);
        const endpoint = query
          ? `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=${max}`
          : `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=${max}`;
        const res = await safeExternalFetch(endpoint);
        const json = JSON.parse(res.text);
        const stories = (json.hits || []).slice(0, max).map((h: any) => ({
          title: h.title,
          points: h.points,
          comments: h.num_comments,
          author: h.author,
          url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
          hnUrl: `https://news.ycombinator.com/item?id=${h.objectID}`,
        }));
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `Loaded ${stories.length} Hacker News stories`,
          sourceUrl: stories[0]?.hnUrl || 'https://news.ycombinator.com/',
          data: { stories },
          durationMs: Date.now() - started,
        };
      }

      case 'dictionary_lookup': {
        const word = String(args.word || '').trim().toLowerCase().replace(/[^a-z-]/g, '');
        if (!word) throw new Error('Provide a single English word.');
        const res = await safeExternalFetch(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
        );
        if (res.status >= 400) {
          return {
            ok: false,
            pluginId: meta.pluginId,
            pluginName: meta.pluginName,
            toolName,
            summary: `No dictionary entry found for "${word}".`,
            error: `Word "${word}" not found.`,
            durationMs: Date.now() - started,
          };
        }
        const entries = JSON.parse(res.text);
        const entry = entries?.[0];
        const meanings = (entry?.meanings || []).slice(0, 3).map((m: any) => ({
          partOfSpeech: m.partOfSpeech,
          definitions: (m.definitions || []).slice(0, 2).map((d: any) => ({
            definition: d.definition,
            example: d.example,
          })),
          synonyms: (m.synonyms || []).slice(0, 6),
        }));
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `${entry?.word || word}${entry?.phonetic ? ` (${entry.phonetic})` : ''}`,
          sourceUrl: entry?.sourceUrls?.[0],
          data: { word: entry?.word || word, phonetic: entry?.phonetic, meanings },
          durationMs: Date.now() - started,
        };
      }

      case 'json_data_inspector': {
        const jsonText = String(args.jsonText || '');
        const dotPath = typeof args.path === 'string' ? args.path.trim() : '';
        const parsed = JSON.parse(jsonText);
        const stats = inferJsonSchema(parsed);
        let extracted: unknown = undefined;
        if (dotPath) {
          extracted = dotPath.split('.').reduce<any>((acc, key) => (acc == null ? undefined : acc[key]), parsed);
        }
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: `Valid JSON · ${stats.keys} keys · depth ${stats.maxDepth}`,
          data: { valid: true, stats: { keys: stats.keys, maxDepth: stats.maxDepth }, schema: stats.schema, extracted },
          durationMs: Date.now() - started,
        };
      }

      case 'fetch_web_page': {
        const rawUrl = String(args.url || '').trim();
        const res = await safeExternalFetch(rawUrl);
        if (res.status >= 400) {
          throw new Error(`Page returned HTTP ${res.status}.`);
        }
        const extracted = res.contentType.includes('text/html')
          ? extractReadableTextFromHtml(res.text)
          : { title: new URL(res.finalUrl).hostname, text: res.text.slice(0, 7000) };
        return {
          ok: true,
          pluginId: meta.pluginId,
          pluginName: meta.pluginName,
          toolName,
          summary: extracted.title || new URL(res.finalUrl).hostname,
          sourceUrl: res.finalUrl,
          data: { url: res.finalUrl, title: extracted.title, content: extracted.text },
          durationMs: Date.now() - started,
        };
      }

      default:
        throw new Error(`Unknown plugin tool "${toolName}".`);
    }
  } catch (err: any) {
    return {
      ok: false,
      pluginId: meta.pluginId,
      pluginName: meta.pluginName,
      toolName,
      summary: `Failed: ${err?.message || 'Plugin execution error'}`,
      error: err?.message || 'Plugin execution error',
      durationMs: Date.now() - started,
    };
  }
}

export const DEFAULT_PLUGIN_TEST_ARGS: Record<string, Record<string, unknown>> = {
  wikipedia: { query: 'Alan Turing' },
  'arxiv-scholar': { query: 'transformer attention', maxResults: 2 },
  calculator: { expression: '(14850 * 1.18)^2 / sqrt(289)' },
  'weather-pulse': { location: 'San Francisco' },
  'currency-fx': { amount: 100, from: 'USD', to: 'EUR' },
  'time-world': { timezone: 'UTC' },
  'github-explorer': { query: 'facebook/react' },
  'hacker-news': { query: 'AI', maxResults: 3 },
  'dictionary-ref': { word: 'ephemeral' },
  'json-inspector': { jsonText: '{"name":"Karla","plugins":12,"active":true}' },
  'url-reader': { url: 'https://example.com' },
};
