import React, { useState } from 'react';
import { X, Play, Code2, Download, Copy, Check, Smartphone, Monitor, RotateCw } from 'lucide-react';

interface CodeArtifactViewerProps {
  artifact: {
    title: string;
    code: string;
    language: string;
  } | null;
  onClose: () => void;
}

export const CodeArtifactViewer: React.FC<CodeArtifactViewerProps> = ({ artifact, onClose }) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [copied, setCopied] = useState(false);
  const [key, setKey] = useState(0);

  if (!artifact) return null;

  const isPreviewSupported = ['html', 'svg', 'javascript', 'js'].includes(artifact.language.toLowerCase());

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
    const ext = artifact.language.toLowerCase() === 'typescript' ? 'ts'
      : artifact.language.toLowerCase() === 'javascript' ? 'js'
      : artifact.language.toLowerCase() === 'html' ? 'html'
      : artifact.language.toLowerCase() === 'python' ? 'py'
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
    <div className="h-full flex flex-col bg-[#12131b] border-l border-zinc-800/80 shadow-2xl transition-all">
      {/* Canvas Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-[#161722]">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
          <span className="font-semibold text-sm text-zinc-100 truncate">
            {artifact.title || 'Canvas Workspace'}
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 uppercase">
            {artifact.language}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isPreviewSupported && (
            <div className="flex bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 text-xs">
              <button
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all ${
                  activeTab === 'preview'
                    ? 'bg-indigo-600 text-white font-medium shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                Preview
              </button>
              <button
                onClick={() => setActiveTab('code')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all ${
                  activeTab === 'code'
                    ? 'bg-indigo-600 text-white font-medium shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                Code
              </button>
            </div>
          )}

          {activeTab === 'preview' && isPreviewSupported && (
            <div className="hidden sm:flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-0.5">
              <button
                onClick={() => setViewport('desktop')}
                className={`p-1.5 rounded ${viewport === 'desktop' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                title="Desktop View"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewport('mobile')}
                className={`p-1.5 rounded ${viewport === 'mobile' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                title="Mobile View"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setKey((k) => k + 1)}
                className="p-1.5 rounded text-zinc-500 hover:text-zinc-300"
                title="Reload Preview"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
            title="Copy Code"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            onClick={handleDownload}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
            title="Download File"
          >
            <Download className="w-4 h-4" />
          </button>

          <div className="w-px h-4 bg-zinc-800 mx-1" />

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
            title="Close Canvas"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden relative bg-[#0e0f17]">
        {activeTab === 'preview' && isPreviewSupported ? (
          <div className="w-full h-full flex items-center justify-center p-4 bg-zinc-950/50">
            <div
              className={`h-full bg-white transition-all rounded-lg overflow-hidden shadow-2xl border border-zinc-800/50 ${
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
        ) : (
          <div className="w-full h-full overflow-auto p-4 font-mono text-[13px] leading-relaxed text-zinc-200 bg-[#0a0b10]">
            <pre>
              <code>{artifact.code}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
