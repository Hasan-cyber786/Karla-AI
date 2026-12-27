import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldAlert,
  Ban,
  Check,
  Plug,
} from 'lucide-react';
import type { PluginToolCallTrace } from '../types/plugins';

interface PluginCallTraceProps {
  calls: PluginToolCallTrace[];
  onApproveOnce?: (pluginId: string, toolName: string) => void;
  onAlwaysAllow?: (pluginId: string, toolName: string) => void;
  onDeny?: (pluginId: string, toolName: string) => void;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const PluginCallTrace: React.FC<PluginCallTraceProps> = ({
  calls,
  onApproveOnce,
  onAlwaysAllow,
  onDeny,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  if (!calls || calls.length === 0) return null;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mb-3 space-y-2">
      {calls.map((call) => {
        const isExpanded = !!expandedIds[call.id];
        const safeUrl = isSafeHttpUrl(call.sourceUrl) ? call.sourceUrl : undefined;

        if (call.status === 'awaiting_approval') {
          return (
            <div
              key={call.id}
              className="rounded-xl border border-amber-300/80 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/25 p-3.5 text-xs space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                    Permission required for {call.pluginName}
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Karla wants to run <span className="font-mono text-zinc-800 dark:text-zinc-200">{call.toolName}</span> with the parameters below.
                  </p>
                  <pre className="mt-2 p-2.5 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 overflow-x-auto max-h-28">
                    {JSON.stringify(call.args, null, 2)}
                  </pre>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => onDeny?.(call.pluginId, call.toolName)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Deny</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAlwaysAllow?.(call.pluginId, call.toolName)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Always allow</span>
                </button>
                <button
                  type="button"
                  onClick={() => onApproveOnce?.(call.pluginId, call.toolName)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:opacity-90 font-semibold transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plug className="w-3.5 h-3.5" />
                  <span>Allow once</span>
                </button>
              </div>
            </div>
          );
        }

        return (
          <div
            key={call.id}
            className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 overflow-hidden text-xs"
          >
            <button
              type="button"
              onClick={() => toggleExpand(call.id)}
              className="w-full flex items-center justify-between gap-3 px-3 py-2 text-left hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                {call.status === 'running' ? (
                  <Loader2 className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-300 animate-spin shrink-0" />
                ) : call.status === 'completed' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : call.status === 'denied' ? (
                  <Ban className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {call.pluginName}
                </span>
                <span className="text-zinc-400 dark:text-zinc-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-zinc-600 dark:text-zinc-400 truncate">
                  {call.status === 'running'
                    ? 'Running tool...'
                    : call.resultSummary || call.error || call.toolName}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums font-mono">
                {typeof call.durationMs === 'number' && call.status !== 'running' && (
                  <span>{call.durationMs}ms</span>
                )}
                {isExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </div>
            </button>

            {isExpanded && (
              <div className="px-3 pb-3 pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800 space-y-2 text-[11px]">
                <div>
                  <div className="text-zinc-500 dark:text-zinc-400 mb-1 font-medium">Input</div>
                  <pre className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 font-mono text-zinc-700 dark:text-zinc-300 overflow-x-auto max-h-32">
                    {JSON.stringify(call.args, null, 2)}
                  </pre>
                </div>

                {call.resultData !== undefined && (
                  <div>
                    <div className="text-zinc-500 dark:text-zinc-400 mb-1 font-medium">Output</div>
                    <pre className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 font-mono text-zinc-700 dark:text-zinc-300 overflow-x-auto max-h-44">
                      {typeof call.resultData === 'string'
                        ? call.resultData.slice(0, 2000)
                        : JSON.stringify(call.resultData, null, 2).slice(0, 2000)}
                    </pre>
                  </div>
                )}

                {call.error && (
                  <div className="text-rose-600 dark:text-rose-400 font-medium">
                    Error: {call.error}
                  </div>
                )}

                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white underline underline-offset-2"
                  >
                    <span>Open source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
