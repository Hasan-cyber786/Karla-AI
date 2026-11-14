import React, { useState } from 'react';
import {
  X,
  Play,
  Code2,
  Download,
  Copy,
  Check,
  Smartphone,
  Monitor,
  RotateCw,
  Terminal,
  Trash2,
} from 'lucide-react';

interface CodeArtifactViewerProps {
  artifact: {
    title: string;
    code: string;
    language: string;
  } | null;
  onClose: () => void;
}

export const CodeArtifactViewer: React.FC<CodeArtifactViewerProps> = ({ artifact, onClose }) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'console'>('preview');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [copied, setCopied] = useState(false);
  const [key, setKey] = useState(0);

  // Terminal console execution state
  const [consoleLogs, setConsoleLogs] = useState<Array<{ type: 'log' | 'error' | 'warn'; text: string }>>([]);
  const [executionTime, setExecutionTime] = useState<number | null>(null);

  if (!artifact) return null;

  const isPreviewSupported = ['html', 'svg', 'javascript', 'js'].includes(artifact.language.toLowerCase());
  const isRunnable = ['javascript', 'js', 'typescript', 'ts'].includes(artifact.language.toLowerCase());

  // Execute JavaScript code in isolated sandbox
  const runCodeInSandbox = () => {
    setActiveTab('console');
    const logs: Array<{ type: 'log' | 'error' | 'warn'; text: string }> = [];
    const startTime = performance.now();

    try {
      // Create a mock console
      const customConsole = {
        log: (...args: any[]) => {
          logs.push({
            type: 'log',
            text: args.map((a) => (typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a))).join(' '),
          });
        },
        error: (...args: any[]) => {
          logs.push({
            type: 'error',
            text: args.map((a) => (typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a))).join(' '),
          });
        },
        warn: (...args: any[]) => {
          logs.push({
            type: 'warn',
            text: args.map((a) => (typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a))).join(' '),
          });
        },
      };

      // Strip import/export statements for browser evaluation
      const cleanCode = artifact.code
        .replace(/^import .* from .*$/gm, '// [import skipped in sandbox]')
        .replace(/^export default /gm, '')
        .replace(/^export /gm, '');

      // Evaluate within closure
      const fn = new Function('console', cleanCode);
      const result = fn(customConsole);

      if (result !== undefined) {
        logs.push({
          type: 'log',
          text: `➔ Return Value: ${typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result)}`,
        });
      }

      if (logs.length === 0) {
        logs.push({ type: 'log', text: 'Program completed with no console output.' });
      }
    } catch (err: any) {
      logs.push({
        type: 'error',
        text: `Runtime Error: ${err.message || String(err)}`,
      });
    }

    const elapsed = Math.round(performance.now() - startTime);
    setExecutionTime(elapsed);
    setConsoleLogs(logs);
  };

  // Generate preview document HTML
  const getPreviewDoc = () => {
    if (artifact.language.toLowerCase() === 'svg') {
      return `<!DOCTYPE html>
<html>
<head>
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #09090b; }
    svg { max-width: 90%; max-height: 90vh; }
  </style>
</head>
<body>${artifact.code}</body>
</html>`;
    }

    if (artifact.code.includes('<html') || artifact.code.includes('<!DOCTYPE')) {
      return artifact.code;
    }

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #ffffff; color: #111827; padding: 1.5rem; }
  </style>
</head>
<body>
  ${artifact.code}
</body>
</html>`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(artifact.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext =
      artifact.language.toLowerCase() === 'typescript'
        ? 'ts'
        : artifact.language.toLowerCase() === 'javascript'
        ? 'js'
        : artifact.language.toLowerCase() === 'html'
        ? 'html'
        : artifact.language.toLowerCase() === 'python'
        ? 'py'
        : 'txt';
    const blob = new Blob([artifact.code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `artifact-${Date.now()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col bg-gradient-to-b from-white via-zinc-50 to-zinc-100 dark:from-zinc-900 dark:via-zinc-950 dark:to-black border-l border-zinc-200 dark:border-zinc-800 shadow-xl transition-all">
      {/* Canvas Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="w-2.5 h-2.5 rounded-full bg-zinc-900 dark:bg-white animate-pulse" />
          <span className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
            {artifact.title || 'Code Canvas'}
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 uppercase">
            {artifact.language}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Tab Navigation */}
          <div className="flex bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg p-0.5 text-xs">
            {isPreviewSupported && (
              <button
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  activeTab === 'preview'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-medium shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('code')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                activeTab === 'code'
                  ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-medium shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Code</span>
            </button>

            {isRunnable && (
              <button
                onClick={runCodeInSandbox}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  activeTab === 'console'
                    ? 'bg-emerald-600 text-white font-medium shadow-xs'
                    : 'text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                }`}
                title="Execute code in sandbox"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Run</span>
              </button>
            )}
          </div>

          {activeTab === 'preview' && isPreviewSupported && (
            <div className="hidden sm:flex items-center bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg p-0.5">
              <button
                onClick={() => setViewport('desktop')}
                className={`p-1.5 rounded cursor-pointer ${
                  viewport === 'desktop'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
                title="Desktop View"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewport('mobile')}
                className={`p-1.5 rounded cursor-pointer ${
                  viewport === 'mobile'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
                title="Mobile View"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setKey((k) => k + 1)}
                className="p-1.5 rounded text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                title="Reload Preview"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            title="Copy Code"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            onClick={handleDownload}
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            title="Download File"
          >
            <Download className="w-4 h-4" />
          </button>

          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-1" />

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            title="Close Canvas"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden relative bg-zinc-50/80 dark:bg-zinc-950/80">
        {activeTab === 'preview' && isPreviewSupported ? (
          <div className="w-full h-full flex items-center justify-center p-4 bg-gradient-to-br from-zinc-50 via-white to-zinc-100 dark:from-zinc-900 dark:via-zinc-950 dark:to-black">
            <div
              className={`h-full bg-white transition-all rounded-lg overflow-hidden shadow-lg border border-zinc-200 dark:border-zinc-800 ${
                viewport === 'mobile' ? 'w-[375px]' : 'w-full'
              }`}
            >
              <iframe
                key={key}
                title="Artifact Preview"
                srcDoc={getPreviewDoc()}
                className="w-full h-full border-none"
                sandbox="allow-scripts allow-modals allow-forms allow-same-origin"
              />
            </div>
          </div>
        ) : activeTab === 'console' ? (
          /* Terminal Console Output */
          <div className="w-full h-full flex flex-col bg-white dark:bg-zinc-950 text-xs font-mono">
            <div className="flex items-center justify-between px-4 py-2 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold text-zinc-900 dark:text-white">Execution Console</span>
                {executionTime !== null && (
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">({executionTime}ms)</span>
                )}
              </div>
              <button
                onClick={() => setConsoleLogs([])}
                className="p-1 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded cursor-pointer"
                title="Clear console logs"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <div className="flex-1 p-4 overflow-y-auto space-y-2">
              {consoleLogs.map((log, i) => (
                <div
                  key={i}
                  className={`leading-relaxed whitespace-pre-wrap ${
                    log.type === 'error'
                      ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 p-2 rounded-lg border border-rose-200 dark:border-rose-800'
                      : log.type === 'warn'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {log.text}
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Raw Code View with line numbers styling */
          <div className="w-full h-full overflow-auto p-4 font-mono text-[13px] leading-relaxed text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-950">
            <pre>
              <code>{artifact.code}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
