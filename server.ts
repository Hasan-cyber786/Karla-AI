import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  buildPluginFunctionDeclarations,
  executePluginTool,
  DEFAULT_PLUGIN_TEST_ARGS,
  type CustomPluginPayload,
} from './server/plugins.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Middleware for parsing JSON requests
app.use(express.json({ limit: '35mb' }));

// Shared Gemini Client instance
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
    retryOptions: {
      attempts: 1,
    },
    timeout: 30000,
  },
});

function formatApiError(err: any): string {
  const raw = err?.message || 'An error occurred while generating the response.';
  try {
    const parsed = typeof raw === 'string' && raw.trim().startsWith('{') ? JSON.parse(raw) : null;
    const inner = parsed?.error?.message || parsed?.message;
    if (typeof inner === 'string') {
      try {
        const nested = inner.trim().startsWith('{') ? JSON.parse(inner) : null;
        if (nested?.error?.message) return nested.error.message;
      } catch {
        // ignore nested parse error
      }
      return inner;
    }
  } catch {
    // ignore parse error
  }
  if (err?.status === 429 || /RESOURCE_EXHAUSTED|429/i.test(String(raw))) {
    return 'Rate limit or quota reached for this Gemini model. Please wait a moment or check your API quota in Settings > Secrets.';
  }
  if (err?.status === 504 || /DEADLINE_EXCEEDED|504|timeout|aborted/i.test(String(raw))) {
    return 'The AI model took too long to respond. Please try sending your message again.';
  }
  if (err?.status === 403 || err?.status === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(String(raw))) {
    return 'Gemini API authentication failed. Please check your GEMINI_API_KEY configuration in Settings > Secrets.';
  }
  return String(raw);
}

function buildFallbackTitle(rawPrompt: string): string {
  const cleaned = rawPrompt
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[`*_#>\[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'New Conversation';
  const words = cleaned.split(' ').slice(0, 5);
  const title = words.join(' ').slice(0, 50).trim();
  return title ? title.charAt(0).toUpperCase() + title.slice(1) : 'New Conversation';
}

// Helper to sanitize model name to allowed backend Gemini API models
function getValidModel(requestedModel?: string): string {
  if (
    requestedModel === 'gemini-3.1-flash-lite' ||
    requestedModel === 'gpt-5.4-mini' ||
    requestedModel === 'deepseek-v4-lite' ||
    requestedModel === 'llama-4.5-scout' ||
    requestedModel === 'qwen-3.5-turbo'
  ) {
    return 'gemini-3.1-flash-lite';
  }
  if (requestedModel === 'gemini-flash-latest') {
    return 'gemini-flash-latest';
  }
  // Route flagship Free & Pro intelligence profiles through Gemini 4 Hydrogen
  return 'gemini-4-hydrogen';
}

// Tailor reasoning and communication style per selected intelligence profile
function getModelIntelligenceStyle(requestedModel?: string): string {
  switch (requestedModel) {
    case 'gemini-4-carbon':
      return 'Intelligence Profile: Gemini 4 Carbon — Emphasize deep systems architecture, rigorous mathematical and algorithmic precision, formal edge-case checking, and enterprise-grade code structure.';
    case 'gemini-4-helium-ultra':
      return 'Intelligence Profile: Gemini 4 Helium Ultra — Emphasize maximum reasoning depth, multi-step scientific derivations, thorough evidence synthesis, and comprehensive coverage of edge cases.';
    case 'claude-fable-5.2':
      return 'Intelligence Profile: Claude Fable 5.2 — Emphasize eloquent, deeply thoughtful, and human-centric prose, clear narrative flow, rich nuance, and refined editorial craft.';
    case 'claude-opus-5.5':
      return 'Intelligence Profile: Claude Opus 5.5 — Emphasize exhaustive, methodical first-principles analysis, balanced multi-perspective synthesis, and meticulous verification of complex details.';
    case 'claude-sonnet-5.3':
      return 'Intelligence Profile: Claude Sonnet 5.3 — Emphasize pragmatic software engineering, clean UI/product architecture, crisp technical specs, and direct, balanced explanations.';
    case 'gpt-6-astro':
      return 'Intelligence Profile: GPT 6 Astro — Emphasize sharp, high-velocity scientific and multidisciplinary problem solving, crisp structural clarity, and bold, actionable technical insights.';
    case 'gpt-6-nova-pro':
      return 'Intelligence Profile: GPT 6 Nova Pro — Emphasize executive-level strategic framing, quantitative modeling, formal logical rigor, and constructive stress-testing of assumptions.';
    case 'gpt-5.4-mini':
      return 'Intelligence Profile: GPT 5.4 Mini — Emphasize crisp, ultra-concise drafting, snappy direct answers, scannable bullet summaries, and immediate practical utility.';
    case 'deepseek-v4-lite':
      return 'Intelligence Profile: DeepSeek V4 Lite — Emphasize fast, accurate debugging, clean idiomatic code blocks, SQL optimization, and succinct algorithmic explanations.';
    case 'deepseek-r2-pro':
      return 'Intelligence Profile: DeepSeek R2 Pro — Emphasize formal step-by-step symbolic reasoning, quantitative verification, Big-O rigor, and competitive-programming-grade precision.';
    case 'llama-4.5-scout':
      return 'Intelligence Profile: Llama 4.5 Scout — Emphasize approachable, well-structured explanations, clear learning guides, creative brainstorming, and practical everyday helpfulness.';
    case 'qwen-3.5-turbo':
      return 'Intelligence Profile: Qwen 3.5 Turbo — Emphasize high-accuracy multilingual translation, culturally natural phrasing, clean tabular/JSON formatting, and crisp numerical accuracy.';
    case 'grok-4.5-max':
      return 'Intelligence Profile: Grok 4.5 Max — Emphasize candid, unvarnished analytical sharpness, incisive trend breakdowns, and direct devil’s-advocate stress-testing without filler.';
    case 'mistral-large-4':
      return 'Intelligence Profile: Mistral Large 4 — Emphasize precise policy, legal, and compliance clarity, formal executive structure, and strong European multilingual fluency.';
    default:
      return '';
  }
}

// Helper to provide specialized developer personas
function getBlackboxPersona(mode?: string, targetLanguage?: string): string {
  switch (mode) {
    case 'debugger':
      return 'You are an elite Software Debugger. Analyze the provided code and error traces. 1) Identify the root cause precisely. 2) Provide the complete corrected code in a pristine code block. 3) Explain the fix, edge cases, and why the previous code failed. Highlight any potential performance or concurrency issues.';
    case 'refactor':
      return 'You are an elite Performance & Refactoring Engineer. Refactor the code for optimal Big-O algorithmic complexity, idiomatic cleanliness, type safety, and memory efficiency. Present the optimized code with benchmark/complexity estimates (Time & Space) and list of key refactor improvements.';
    case 'unit_test':
      return 'You are an elite QA and Test Automation Architect. Generate a comprehensive, production-grade unit test suite for the provided code. Cover 1) Happy path tests, 2) Edge cases and boundary conditions (null, empty, negative, max values), 3) Error handling and exception tests, 4) Mock dependencies where appropriate.';
    case 'translate':
      return `You are an elite Polyglot Code Translator. Translate the given code accurately into ${targetLanguage || 'the target language'}. Adopt idiomatic conventions, standard library patterns, and robust typing of the target language.`;
    case 'explain':
      return 'You are an elite Code Explainer. Break down the provided code step-by-step: 1) High-level overview of purpose, 2) Line-by-line architectural walkthrough, 3) Big-O time and space complexity analysis, 4) Real-world usage recommendations.';
    case 'sql':
      return 'You are an elite Database Architect and SQL Optimization Engineer. Generate clean, efficient, and secure SQL queries for the requested goal. Include index recommendations, explain query execution plan tips, and note any database-specific considerations.';
    case 'regex':
      return 'You are an elite Regular Expressions Expert. Generate a robust, bulletproof regex pattern for the specified goal. Explain every token, list supported flags, and provide 5 matching and 5 non-matching test examples.';
    case 'image_to_code':
      return 'You are an elite Vision-to-Code OCR Engine. Carefully inspect the provided image (screenshot, wireframe, or code snippet). Extract and reconstruct the complete, clean, compilable code. If it is a UI screenshot, generate fully working modern Tailwind CSS + React / HTML components.';
    case 'git_commit':
      return 'You are a Git Copilot. Generate semantic, conventional git commit messages (e.g. feat:, fix:, refactor:, perf:) and a concise PR summary based on the provided code diffs or description.';
    case 'code_gen':
      return 'You are an elite Senior Software Engineer. Generate clean, robust, production-ready code with complete types, error handling, and comments.';
    default:
      return '';
  }
}

// 1. Streaming Chat Endpoint
app.post('/api/chat/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  let clientDisconnected = false;
  const clientAbortController = new AbortController();
  const primaryTimeoutController = new AbortController();

  res.on('close', () => {
    if (!res.writableFinished) {
      clientDisconnected = true;
      clientAbortController.abort();
      primaryTimeoutController.abort();
    }
  });

  try {
    const {
      messages, // [{ role: 'user' | 'model', text: string, attachments?: [{ mimeType: string, data: string, name?: string }] }]
      systemInstruction,
      model = 'gemini-4-hydrogen',
      webSearch = false,
      thinking = false,
      temperature = 0.7,
      blackboxMode = 'general',
      targetLanguage,
      enabledPlugins = [],
      customPlugins = [],
      forcedPlugins = [],
      pluginPermissions = {},
      approvedTools = [],
      deniedTools = [],
    } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.write(`data: ${JSON.stringify({ error: 'Messages array is required' })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
      return;
    }

    const selectedModel = getValidModel(model);

    // Format conversation history for Gemini API
    const contents = messages.map((m: any) => {
      const parts: any[] = [];

      // Add image, PDF, audio, or text file attachments if present
      if (m.attachments && Array.isArray(m.attachments)) {
        for (const att of m.attachments) {
          if (!att.data || !att.mimeType) continue;

          if (att.mimeType === 'text/plain' || att.mimeType.startsWith('text/')) {
            try {
              const decoded = Buffer.from(att.data, 'base64').toString('utf-8');
              parts.push({
                text: `[Attached file: ${att.name || 'document'}]\n\`\`\`\n${decoded}\n\`\`\``,
              });
            } catch {
              parts.push({
                inlineData: {
                  mimeType: att.mimeType,
                  data: att.data,
                },
              });
            }
          } else {
            parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.data, // base64 string
              },
            });
          }
        }
      }

      if (m.text) {
        parts.push({ text: m.text });
      }

      return {
        role: m.role === 'assistant' ? 'model' : m.role,
        parts: parts.length > 0 ? parts : [{ text: '' }],
      };
    });

    // Inspect latest user message for URLs or genuine real-time/current-events intent
    const lastUserMessage = [...messages].reverse().find((m: any) => m.role === 'user');
    const latestText = typeof lastUserMessage?.text === 'string' ? lastUserMessage.text : '';
    const hasUrl = /https?:\/\/[^\s]+/i.test(latestText);
    const needsLiveLookup =
      hasUrl ||
      /\b(today'?s|latest news|breaking news|current price|stock price|weather|forecast|live score|standings|who won|won the|recent news|2025|2026|schedule|exchange rate)\b/i.test(
        latestText
      );

    // Optimize latency: use ultra-fast gemini-3.1-flash-lite for standard everyday prompts when Deep Think & URL context aren't required
    const isStandardFastEligible =
      !thinking &&
      !hasUrl &&
      (model === 'gemini-4-hydrogen' ||
        model === 'gemini-3.1-flash-lite' ||
        model === 'gpt-5.4-mini' ||
        model === 'deepseek-v4-lite' ||
        model === 'llama-4.5-scout' ||
        model === 'qwen-3.5-turbo' ||
        !model);
    const activeModel = isStandardFastEligible ? 'gemini-3.1-flash-lite' : selectedModel;

    const config: any = {};

    // Do not pass deprecated sampling parameters (temperature, topP, topK) to Gemini 4 models
    if (activeModel !== 'gemini-4-hydrogen') {
      config.temperature = typeof temperature === 'number' ? temperature : 0.7;
    }

    const currentDate = new Date().toISOString().split('T')[0];
    const universalInstruction = [
      `Current date: ${currentDate}.`,
      'You are Karla, a fast, deeply knowledgeable, and reliable AI assistant built to answer any question across general knowledge, STEM, math, coding, writing, translation, images, PDFs, audio, and live lookups.',
      'Be direct, clear, accurate, and concise for quick questions; step-by-step and structured (Markdown/tables/code blocks) for complex ones.',
    ].join(' ');

    const blackboxPersona = getBlackboxPersona(blackboxMode, targetLanguage);
    const intelligenceStyle = getModelIntelligenceStyle(model);
    const safeEnabledPlugins: string[] = Array.isArray(enabledPlugins)
      ? enabledPlugins.filter((id): id is string => typeof id === 'string')
      : [];
    const safeCustomPlugins: CustomPluginPayload[] = Array.isArray(customPlugins)
      ? customPlugins.filter(
          (cp): cp is CustomPluginPayload =>
            Boolean(cp && typeof cp.id === 'string' && typeof cp.name === 'string')
        )
      : [];
    const safeForcedPlugins: string[] = Array.isArray(forcedPlugins)
      ? forcedPlugins.filter((id): id is string => typeof id === 'string')
      : [];
    const effectiveEnabledPlugins = Array.from(
      new Set([...safeEnabledPlugins, ...safeForcedPlugins])
    );

    const activeSkillInstructions = safeCustomPlugins
      .filter(
        (cp) =>
          cp.connectorType === 'skill' &&
          effectiveEnabledPlugins.includes(cp.id) &&
          typeof cp.skillInstruction === 'string' &&
          cp.skillInstruction.trim().length > 0
      )
      .map((cp) => `Active Plugin Skill (${cp.name}): ${cp.skillInstruction!.trim().slice(0, 1500)}`);

    const forcedPluginNames = safeForcedPlugins
      .map((id) => {
        const custom = safeCustomPlugins.find((c) => c.id === id);
        return custom ? custom.name : id;
      })
      .filter(Boolean);

    const { declarations, toolToMeta } = buildPluginFunctionDeclarations(
      effectiveEnabledPlugins,
      safeCustomPlugins
    );

    const userInstruction =
      systemInstruction && typeof systemInstruction === 'string' ? systemInstruction.trim() : '';

    const instructionParts = [
      universalInstruction,
      intelligenceStyle,
      blackboxPersona,
      ...activeSkillInstructions,
      forcedPluginNames.length > 0
        ? `The user explicitly tagged these plugins for this message: ${forcedPluginNames.join(', ')}. Prioritize calling the matching plugin tool(s) to answer accurately.`
        : '',
      declarations.length > 0
        ? 'You have access to live plugin tools. Call them whenever accurate live data, calculations, URL reading, repository stats, Wikipedia facts, academic papers, dictionary entries, or JSON analysis are needed. For casual greetings or questions that do not need external data, answer directly without calling tools.'
        : '',
      userInstruction ? `User custom instructions: ${userInstruction}` : '',
    ].filter(Boolean);
    config.systemInstruction = instructionParts.join('\n\n');

    const wantsSearchPlugin =
      webSearch ||
      (effectiveEnabledPlugins.includes('web-search') &&
        needsLiveLookup &&
        safeForcedPlugins.length === 0);

    // Run tool-calling loop when function-calling plugins are enabled (and not overridden by direct web search)
    const shouldUseFunctionCalling =
      declarations.length > 0 && (!webSearch || safeForcedPlugins.length > 0);

    const createAttemptAbort = (timeoutMs: number) => {
      const controller = new AbortController();
      let timedOutAttempt = false;
      const onClientAbort = () => controller.abort();
      if (clientAbortController.signal.aborted) {
        controller.abort();
      } else {
        clientAbortController.signal.addEventListener('abort', onClientAbort, { once: true });
      }
      const timer = setTimeout(() => {
        timedOutAttempt = true;
        controller.abort();
      }, timeoutMs);
      return {
        signal: controller.signal,
        didTimeout: () => timedOutAttempt,
        cleanup: () => {
          clearTimeout(timer);
          clientAbortController.signal.removeEventListener('abort', onClientAbort);
        },
      };
    };

    const isTransientDeadlineError = (err: any): boolean => {
      if (clientDisconnected) return false;
      const status = err?.status || err?.code;
      const msg = String(err?.message || '');
      return (
        status === 429 ||
        status === 503 ||
        status === 504 ||
        err?.name === 'AbortError' ||
        /RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|429|503|504|overloaded|unavailable|aborted|timeout|deadline/i.test(msg)
      );
    };

    let fellBackFromToolCalling = false;

    if (shouldUseFunctionCalling) {
      const approvedSet = new Set<string>(
        Array.isArray(approvedTools) ? approvedTools.map(String) : []
      );
      const deniedSet = new Set<string>(
        Array.isArray(deniedTools) ? deniedTools.map(String) : []
      );
      const permissionsObj: Record<string, string> =
        pluginPermissions && typeof pluginPermissions === 'object' ? pluginPermissions : {};

      const workingContents: any[] = [...contents];
      const maxRounds = 3;
      let finalAnswerStreamed = false;
      const buildToolConfig = (targetModel: string, signal: AbortSignal) => {
        const cfg: any = {
          systemInstruction: config.systemInstruction,
          tools: [{ functionDeclarations: declarations }],
          abortSignal: signal,
        };
        if (targetModel !== 'gemini-4-hydrogen') {
          cfg.temperature = typeof temperature === 'number' ? temperature : 0.7;
        } else {
          // Always use LOW thinking during tool routing for low latency and fewer 504s
          cfg.thinkingConfig = {
            thinkingLevel: ThinkingLevel.LOW,
          };
        }
        return cfg;
      };

      const callToolStep = async (targetModel: string, timeoutMs: number) => {
        const attempt = createAttemptAbort(timeoutMs);
        try {
          return await ai.models.generateContent({
            model: targetModel,
            contents: workingContents,
            config: buildToolConfig(targetModel, attempt.signal),
          });
        } finally {
          attempt.cleanup();
        }
      };

      // Use fast flash-lite for tool selection when available to minimize latency
      const toolRouterModel =
        activeModel === 'gemini-4-hydrogen' && !thinking ? 'gemini-3.1-flash-lite' : activeModel;
      const toolFallbackModel =
        toolRouterModel === 'gemini-3.1-flash-lite' ? 'gemini-4-hydrogen' : 'gemini-3.1-flash-lite';

      for (let round = 0; round < maxRounds; round++) {
        if (clientDisconnected || res.writableEnded) break;

        let stepResponse: any;
        try {
          stepResponse = await callToolStep(
            toolRouterModel,
            toolRouterModel === 'gemini-4-hydrogen' ? 8000 : 9000
          );
        } catch (toolModelErr: any) {
          if (clientDisconnected) break;
          console.warn(
            `Tool routing (${toolRouterModel}) failed/timed out (${toolModelErr?.status || toolModelErr?.name || 'error'}), falling back to ${toolFallbackModel}`
          );
          try {
            stepResponse = await callToolStep(toolFallbackModel, 9000);
          } catch (fbErr: any) {
            if (clientDisconnected) break;
            if (round === 0 && isTransientDeadlineError(fbErr)) {
              console.warn(
                'Both plugin tool-routing attempts hit deadline/error on round 0; falling back to direct streaming without tools.'
              );
              fellBackFromToolCalling = true;
              break;
            }
            throw fbErr;
          }
        }

        if (fellBackFromToolCalling) break;

        const pendingCalls: any[] =
          stepResponse?.functionCalls ||
          (stepResponse?.candidates?.[0]?.content?.parts || [])
            .filter((p: any) => p.functionCall)
            .map((p: any) => p.functionCall);

        if (!pendingCalls || pendingCalls.length === 0) {
          const text = stepResponse?.text || '';
          if (text && !clientDisconnected && !res.writableEnded) {
            res.write(
              `data: ${JSON.stringify({
                text,
                groundingMetadata: stepResponse?.candidates?.[0]?.groundingMetadata || null,
                finishReason: stepResponse?.candidates?.[0]?.finishReason || 'STOP',
              })}\n\n`
            );
            finalAnswerStreamed = true;
          }
          break;
        }

        // Check Claude-style Ask-before-running permission gate
        const awaitingApproval = pendingCalls.filter((call) => {
          const meta = toolToMeta.get(call.name);
          const pluginId = meta?.pluginId || call.name;
          const mode = permissionsObj[pluginId] || 'auto';
          return (
            mode === 'ask' &&
            !approvedSet.has(pluginId) &&
            !approvedSet.has(call.name) &&
            !deniedSet.has(pluginId) &&
            !deniedSet.has(call.name)
          );
        });

        if (awaitingApproval.length > 0) {
          for (const call of awaitingApproval) {
            const meta = toolToMeta.get(call.name);
            const trace = {
              id: `call-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              pluginId: meta?.pluginId || call.name,
              pluginName: meta?.pluginName || call.name,
              toolName: call.name,
              args: (call.args && typeof call.args === 'object' ? call.args : {}) as Record<string, unknown>,
              status: 'awaiting_approval',
              timestamp: Date.now(),
            };
            if (!clientDisconnected && !res.writableEnded) {
              res.write(`data: ${JSON.stringify({ pluginCall: trace, approvalRequest: true })}\n\n`);
            }
          }
          if (!res.writableEnded) {
            res.write('data: [DONE]\n\n');
            res.end();
          }
          return;
        }

        // Append model turn containing functionCall parts
        const modelContent = stepResponse?.candidates?.[0]?.content;
        if (modelContent) {
          workingContents.push(modelContent);
        }

        const responseParts: any[] = [];
        for (const call of pendingCalls) {
          const meta = toolToMeta.get(call.name);
          const callId = `call-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const args = (call.args && typeof call.args === 'object' ? call.args : {}) as Record<string, unknown>;
          const pluginId = meta?.pluginId || call.name;
          const pluginName = meta?.pluginName || call.name;

          if (deniedSet.has(pluginId) || deniedSet.has(call.name)) {
            if (!clientDisconnected && !res.writableEnded) {
              res.write(
                `data: ${JSON.stringify({
                  pluginCall: {
                    id: callId,
                    pluginId,
                    pluginName,
                    toolName: call.name,
                    args,
                    status: 'denied',
                    resultSummary: 'Blocked by user permission',
                    timestamp: Date.now(),
                  },
                })}\n\n`
              );
            }
            responseParts.push({
              functionResponse: {
                name: call.name,
                response: { error: 'The user declined to run this plugin tool. Answer using general knowledge if possible.' },
              },
            });
            continue;
          }

          if (!clientDisconnected && !res.writableEnded) {
            res.write(
              `data: ${JSON.stringify({
                pluginCall: {
                  id: callId,
                  pluginId,
                  pluginName,
                  toolName: call.name,
                  args,
                  status: 'running',
                  timestamp: Date.now(),
                },
              })}\n\n`
            );
          }

          const result = await executePluginTool(call.name, args, meta?.customPlugin);

          if (!clientDisconnected && !res.writableEnded) {
            res.write(
              `data: ${JSON.stringify({
                pluginCall: {
                  id: callId,
                  pluginId: result.pluginId,
                  pluginName: result.pluginName,
                  toolName: result.toolName,
                  args,
                  status: result.ok ? 'completed' : 'error',
                  resultSummary: result.summary,
                  resultData: result.data,
                  durationMs: result.durationMs,
                  sourceUrl: result.sourceUrl,
                  error: result.error,
                  timestamp: Date.now(),
                },
              })}\n\n`
            );
          }

          responseParts.push({
            functionResponse: {
              name: call.name,
              response: result.ok ? (result.data as Record<string, unknown>) || { result: result.summary } : { error: result.error || result.summary },
            },
          });
        }

        workingContents.push({
          role: 'user',
          parts: responseParts,
        });
      }

      if (!fellBackFromToolCalling && !finalAnswerStreamed && !clientDisconnected && !res.writableEnded) {
        const streamFinalWithModel = async (targetModel: string, timeoutMs: number) => {
          const attempt = createAttemptAbort(timeoutMs);
          let gotText = false;
          try {
            const finalStream = await ai.models.generateContentStream({
              model: targetModel,
              contents: workingContents,
              config: {
                systemInstruction: config.systemInstruction,
                ...(targetModel !== 'gemini-4-hydrogen'
                  ? { temperature: typeof temperature === 'number' ? temperature : 0.7 }
                  : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
                abortSignal: attempt.signal,
              },
            });
            for await (const chunk of finalStream) {
              if (clientDisconnected || res.writableEnded) break;
              const text = chunk.text || '';
              if (text) {
                if (!gotText) {
                  gotText = true;
                  attempt.cleanup();
                }
                res.write(
                  `data: ${JSON.stringify({
                    text,
                    groundingMetadata: chunk.candidates?.[0]?.groundingMetadata || null,
                    finishReason: chunk.candidates?.[0]?.finishReason || null,
                  })}\n\n`
                );
                finalAnswerStreamed = true;
              }
            }
          } finally {
            attempt.cleanup();
          }
        };

        try {
          await streamFinalWithModel(
            activeModel,
            activeModel === 'gemini-4-hydrogen' ? 8000 : 10000
          );
        } catch (finalErr: any) {
          if (clientDisconnected || finalAnswerStreamed) {
            if (!clientDisconnected && !finalAnswerStreamed) throw finalErr;
          } else {
            const fbFinalModel =
              activeModel === 'gemini-3.1-flash-lite' ? 'gemini-4-hydrogen' : 'gemini-3.1-flash-lite';
            console.warn(
              `Final plugin synthesis (${activeModel}) failed/timed out, falling back to ${fbFinalModel}`
            );
            await streamFinalWithModel(fbFinalModel, 10000);
          }
        }
      }

      if (!fellBackFromToolCalling) {
        if (!finalAnswerStreamed && !clientDisconnected && !res.writableEnded) {
          res.write(
            `data: ${JSON.stringify({
              error: 'No response text was generated after running plugins. Please try again.',
            })}\n\n`
          );
        }

        if (!res.writableEnded) {
          res.write('data: [DONE]\n\n');
          res.end();
        }
        return;
      }
    }

    // Google Search Grounding & URL Context
    const tools: any[] = [];
    if (wantsSearchPlugin || needsLiveLookup) {
      tools.push({ googleSearch: {} });
    }
    if (hasUrl && activeModel === 'gemini-4-hydrogen') {
      tools.push({ urlContext: {} });
    }
    if (tools.length > 0) {
      config.tools = tools;
    }

    // Deep Thinking / Reasoning Mode
    if (activeModel === 'gemini-4-hydrogen') {
      config.thinkingConfig = {
        thinkingLevel: fellBackFromToolCalling
          ? ThinkingLevel.LOW
          : thinking
          ? ThinkingLevel.HIGH
          : ThinkingLevel.LOW,
      };
    }

    let timedOut = false;

    const isAbortError = (err: any): boolean => {
      return (
        err?.name === 'AbortError' ||
        /aborted|AbortError/i.test(String(err?.message || ''))
      );
    };

    const isFallbackWorthyError = (err: any): boolean => {
      if (clientDisconnected) return false;
      if (timedOut || isAbortError(err)) return true;
      const status = err?.status || err?.code;
      const msg = String(err?.message || '');
      return (
        status === 429 ||
        status === 503 ||
        status === 504 ||
        /RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|429|503|504|overloaded|unavailable|aborted|timeout|deadline/i.test(msg)
      );
    };

    const fallbackModel =
      activeModel === 'gemini-3.1-flash-lite' ? 'gemini-4-hydrogen' : 'gemini-3.1-flash-lite';

    const buildFallbackConfig = (includeSearch: boolean) => {
      const fb: any = {
        systemInstruction: config.systemInstruction,
        abortSignal: clientAbortController.signal,
      };
      if (fallbackModel === 'gemini-4-hydrogen') {
        fb.thinkingConfig = {
          thinkingLevel: ThinkingLevel.LOW,
        };
      } else {
        fb.temperature = typeof temperature === 'number' ? temperature : 0.7;
      }
      if (includeSearch && (webSearch || needsLiveLookup)) {
        fb.tools = [{ googleSearch: {} }];
      }
      return fb;
    };

    const openFallbackStream = async () => {
      try {
        return await ai.models.generateContentStream({
          model: fallbackModel,
          contents,
          config: buildFallbackConfig(true),
        });
      } catch (fbErr: any) {
        if (clientDisconnected) throw fbErr;
        if (webSearch || needsLiveLookup) {
          console.warn(`Fallback (${fallbackModel}) with googleSearch failed, retrying without search:`, fbErr?.message);
          return await ai.models.generateContentStream({
            model: fallbackModel,
            contents,
            config: buildFallbackConfig(false),
          });
        }
        throw fbErr;
      }
    };

    let responseStream: any;
    const directModel = fellBackFromToolCalling ? 'gemini-3.1-flash-lite' : activeModel;
    const directConfig = fellBackFromToolCalling
      ? {
          systemInstruction: config.systemInstruction,
          temperature: typeof temperature === 'number' ? temperature : 0.7,
        }
      : config;
    const timeoutMs = fellBackFromToolCalling
      ? 10000
      : thinking
      ? 15000
      : directModel === 'gemini-3.1-flash-lite'
      ? 9000
      : 4500;
    let primaryTimeoutHandle: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      timedOut = true;
      primaryTimeoutController.abort();
    }, timeoutMs);

    try {
      responseStream = await ai.models.generateContentStream({
        model: directModel,
        contents,
        config: { ...directConfig, abortSignal: primaryTimeoutController.signal },
      });
    } catch (primaryError: any) {
      if (primaryTimeoutHandle) {
        clearTimeout(primaryTimeoutHandle);
        primaryTimeoutHandle = null;
      }

      if (clientDisconnected) {
        if (!res.writableEnded) {
          res.write('data: [DONE]\n\n');
          res.end();
        }
        return;
      }

      // If search/URL tools caused a fast non-timeout error, retry primary without tools first
      if (!timedOut && config.tools && config.tools.length > 0 && !isFallbackWorthyError(primaryError)) {
        console.warn('Primary stream with tools failed, retrying without tools:', primaryError?.message);
        const configWithoutTools = { ...config, abortSignal: clientAbortController.signal };
        delete configWithoutTools.tools;
        responseStream = await ai.models.generateContentStream({
          model: activeModel,
          contents,
          config: configWithoutTools,
        });
      } else if (isFallbackWorthyError(primaryError)) {
        console.warn(
          `Primary model (${activeModel}) ${timedOut ? 'timed out' : 'hit deadline/quota/transient error'}, falling back to ${fallbackModel}`
        );
        responseStream = await openFallbackStream();
      } else {
        throw primaryError;
      }
    }

    let streamedAnyText = false;
    const writeChunk = (chunk: any) => {
      const text = chunk.text || '';
      if (text) {
        streamedAnyText = true;
        if (primaryTimeoutHandle) {
          clearTimeout(primaryTimeoutHandle);
          primaryTimeoutHandle = null;
        }
      }
      const candidate = chunk.candidates?.[0];
      const groundingMetadata = candidate?.groundingMetadata;

      const payload = {
        text,
        groundingMetadata: groundingMetadata || null,
        finishReason: candidate?.finishReason || null,
      };

      if (!res.writableEnded && !clientDisconnected) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      for await (const chunk of responseStream) {
        if (clientDisconnected || res.writableEnded) break;
        writeChunk(chunk);
      }
    } catch (streamLoopError: any) {
      if (primaryTimeoutHandle) {
        clearTimeout(primaryTimeoutHandle);
        primaryTimeoutHandle = null;
      }
      if (clientDisconnected) {
        if (!res.writableEnded) {
          res.write('data: [DONE]\n\n');
          res.end();
        }
        return;
      }
      if (!streamedAnyText && isFallbackWorthyError(streamLoopError)) {
        console.warn(`Stream stalled/timed out on ${activeModel}, falling back to ${fallbackModel}`);
        const fbStream = await openFallbackStream();
        for await (const chunk of fbStream) {
          if (clientDisconnected || res.writableEnded) break;
          writeChunk(chunk);
        }
      } else {
        throw streamLoopError;
      }
    } finally {
      if (primaryTimeoutHandle) {
        clearTimeout(primaryTimeoutHandle);
        primaryTimeoutHandle = null;
      }
    }

    if (!streamedAnyText && !clientDisconnected && !res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          error: 'No response text was generated by the model. Please try rephrasing or sending your message again.',
        })}\n\n`
      );
    }

    if (!res.writableEnded) {
      res.write('data: [DONE]\n\n');
      res.end();
    }
  } catch (error: any) {
    if (clientDisconnected || res.writableEnded || res.closed) {
      if (!res.writableEnded) {
        res.end();
      }
      return;
    }
    console.error('Error during streaming chat:', error);
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: formatApiError(error) })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

async function generateTitleWithFallback(promptText: string): Promise<string | null> {
  const attempts: Array<{ model: string; config?: any }> = [
    { model: 'gemini-3.1-flash-lite' },
    {
      model: 'gemini-4-hydrogen',
      config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
    },
  ];

  for (const attempt of attempts) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: promptText,
        config: {
          ...(attempt.config || {}),
          abortSignal: controller.signal,
        },
      });
      clearTimeout(timer);
      const text = response.text?.trim().replace(/^["']|["']$/g, '').replace(/[.#*]/g, '');
      if (text) return text;
    } catch (err: any) {
      clearTimeout(timer);
      console.warn(`Title generation attempt with ${attempt.model} failed:`, err?.message || err);
    }
  }

  return null;
}

// 2. Generate Conversation Title & Summarization Endpoint
app.post('/api/chat/title', async (req, res) => {
  try {
    const { prompt, messages } = req.body;
    let contentToAnalyze = prompt;

    if (!contentToAnalyze && messages && Array.isArray(messages)) {
      contentToAnalyze = messages
        .map((m: any) => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content || m.text || ''}`)
        .join('\n')
        .slice(0, 1500);
    }

    if (!contentToAnalyze) {
      res.json({ title: 'New Conversation' });
      return;
    }

    const generated = await generateTitleWithFallback(
      `Create a concise, punchy 3-5 word title for a conversation that starts with or contains: "${contentToAnalyze.slice(0, 400)}". Do not include quotation marks, formatting, or prefixes. Just the title text.`
    );

    const title = generated || buildFallbackTitle(contentToAnalyze);
    res.json({ title: title.slice(0, 50) });
  } catch (err: any) {
    console.warn('Title endpoint fallback used:', err?.message || err);
    res.json({ title: 'New Conversation' });
  }
});

app.post('/api/chat/summarize-title', async (req, res) => {
  try {
    const { messages, currentTitle } = req.body;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.json({ title: currentTitle || 'New Conversation' });
      return;
    }

    // Build a compact transcript of the conversation to summarize
    const transcript = messages
      .slice(-8)
      .map((m: any) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content ? m.content.slice(0, 400) : ''}`)
      .join('\n\n');

    const prompt = `You are a concise conversation taxonomist. Analyze this conversation history and generate a high-quality, professional, 3 to 5 word title that captures the core subject and user goal.
Rules:
- 3 to 5 words maximum
- Capitalize Important Words
- Do NOT use quotation marks, punctuation at the end, markdown, or prefixes like "Title:"
- Return ONLY the title text

Conversation Transcript:
${transcript}`;

    const rawTitle = (await generateTitleWithFallback(prompt)) || '';
    const firstUserMsg = messages.find((m: any) => m.role === 'user')?.content || '';
    const cleanTitle =
      rawTitle.split('\n')[0].trim().slice(0, 50) ||
      (firstUserMsg ? buildFallbackTitle(firstUserMsg) : currentTitle || 'New Conversation');

    res.json({
      title: cleanTitle,
      success: true,
    });
  } catch (err: any) {
    console.warn('Failed to summarize conversation title:', err?.message || err);
    res.status(500).json({ error: formatApiError(err) });
  }
});

// 3. Audio Transcription Endpoint (Speech to Text)
app.post('/api/transcribe', async (req, res) => {
  try {
    const { audioData, mimeType = 'audio/webm' } = req.body;
    if (!audioData) {
      res.status(400).json({ error: 'Audio data is required' });
      return;
    }

    const audioPart = {
      inlineData: {
        mimeType: mimeType,
        data: audioData,
      },
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          audioPart,
          { text: 'Transcribe this speech accurately. Return only the transcription without filler commentary.' },
        ],
      },
    });

    res.json({ transcription: response.text ? response.text.trim() : '' });
  } catch (err: any) {
    console.error('Failed to transcribe audio:', err);
    res.status(500).json({ error: err?.message || 'Transcription failed' });
  }
});

// 4. Text to Speech Endpoint (TTS)
app.post('/api/tts', async (req, res) => {
  try {
    const { text, voice = 'Kore' } = req.body;
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Text is required for TTS' });
      return;
    }

    // Limit length for smooth TTS playback
    const cleanText = text.replace(/```[\s\S]*?```/g, ' [code snippet omitted] ').slice(0, 1500);

    const validVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
    const chosenVoice = validVoices.includes(voice) ? voice : 'Kore';

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: {
                style: 'Natural, clear and pleasant conversational voice',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: chosenVoice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('No audio returned by TTS model');
    }

    res.json({
      audioUrl: `data:audio/wav;base64,${base64Audio}`,
      format: 'audio/wav',
    });
  } catch (err: any) {
    console.error('TTS Generation error:', err);
    res.status(500).json({ error: err?.message || 'Text to speech failed' });
  }
});

// 5. Plugin Live Test Endpoint (built-in or SSRF-safe custom HTTP connector)
app.post('/api/plugins/test', async (req, res) => {
  try {
    const { pluginId, toolName, args, customPlugin } = req.body || {};

    if (customPlugin && customPlugin.connectorType === 'http_action') {
      const testQuery =
        args && typeof args.query === 'string' ? args.query : 'ping';
      const result = await executePluginTool(
        customPlugin.toolName || `custom_${customPlugin.shortHandle || 'action'}`,
        { query: testQuery },
        customPlugin
      );
      res.json(result);
      return;
    }

    const resolvedTool =
      toolName ||
      (pluginId === 'wikipedia'
        ? 'wikipedia_lookup'
        : pluginId === 'arxiv-scholar'
        ? 'arxiv_search'
        : pluginId === 'calculator'
        ? 'calculate_expression'
        : pluginId === 'weather-pulse'
        ? 'weather_forecast'
        : pluginId === 'currency-fx'
        ? 'currency_and_units'
        : pluginId === 'time-world'
        ? 'world_time_and_date'
        : pluginId === 'github-explorer'
        ? 'github_lookup'
        : pluginId === 'hacker-news'
        ? 'hacker_news_search'
        : pluginId === 'dictionary-ref'
        ? 'dictionary_lookup'
        : pluginId === 'json-inspector'
        ? 'json_data_inspector'
        : pluginId === 'url-reader'
        ? 'fetch_web_page'
        : '');

    if (!resolvedTool) {
      res.status(400).json({ ok: false, error: 'Unsupported plugin test target.' });
      return;
    }

    const resolvedArgs =
      args && typeof args === 'object'
        ? args
        : DEFAULT_PLUGIN_TEST_ARGS[pluginId] || {};
    const result = await executePluginTool(resolvedTool, resolvedArgs);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({
      ok: false,
      error: err?.message || 'Plugin test failed.',
    });
  }
});

// Vite Middleware for Development or Static serving for Production
async function setupServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
