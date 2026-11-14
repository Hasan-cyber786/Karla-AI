import React, { useState, useMemo } from 'react';
import { marked } from 'marked';
import { Copy, Check, Code, ExternalLink, Terminal } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  isStreaming?: boolean;
  onOpenArtifact?: (code: string, language: string, title?: string) => void;
}

interface ParsedCodeBlock {
  language: string;
  code: string;
  raw: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  isStreaming = false,
  onOpenArtifact,
}) => {
  // Extract and replace code blocks with markers so we can render interactive React code block cards
  const { renderedHtml, codeBlocks } = useMemo(() => {
    const blocks: ParsedCodeBlock[] = [];
    const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;

    let blockIndex = 0;
    const transformed = content.replace(codeBlockRegex, (match, lang, code) => {
      const placeholder = `___CODE_BLOCK_${blockIndex}___`;
      blocks.push({
        language: lang ? lang.trim().toLowerCase() : 'text',
        code: code.trimEnd(),
        raw: match,
      });
      blockIndex++;
      return placeholder;
    });

    // Configure marked options
    marked.setOptions({
      gfm: true,
      breaks: true,
    });

    const parsed = marked.parse(transformed) as string;

    return {
      renderedHtml: parsed,
      codeBlocks: blocks,
    };
  }, [content]);

  // Split rendered HTML by placeholders to inject interactive code blocks
  const parts = useMemo(() => {
    const result: Array<{ type: 'html' | 'code'; content: string; blockData?: ParsedCodeBlock; id?: number }> = [];
    let remaining = renderedHtml;

    codeBlocks.forEach((block, idx) => {
      const placeholder = `___CODE_BLOCK_${idx}___`;
      // Check if marked wrapped it in <p>___CODE_BLOCK_X___</p>
      const wrappedPlaceholder = `<p>${placeholder}</p>`;

      let splitIdx = remaining.indexOf(wrappedPlaceholder);
      let matchLen = wrappedPlaceholder.length;

      if (splitIdx === -1) {
        splitIdx = remaining.indexOf(placeholder);
        matchLen = placeholder.length;
      }

      if (splitIdx !== -1) {
        const before = remaining.substring(0, splitIdx);
        if (before) {
          result.push({ type: 'html', content: before });
        }
        result.push({ type: 'code', content: block.code, blockData: block, id: idx });
        remaining = remaining.substring(splitIdx + matchLen);
      }
    });

    if (remaining) {
      result.push({ type: 'html', content: remaining });
    }

    return result;
  }, [renderedHtml, codeBlocks]);

  return (
    <div className="prose-ai select-text text-zinc-800 dark:text-zinc-200">
      {parts.map((part, i) => {
        if (part.type === 'code' && part.blockData) {
          return (
            <CodeBlockCard
              key={`code-${part.id}-${i}`}
              code={part.blockData.code}
              language={part.blockData.language}
              onOpenArtifact={onOpenArtifact}
            />
          );
        }
        return (
          <div
            key={`html-${i}`}
            dangerouslySetInnerHTML={{ __html: part.content }}
          />
        );
      })}
      {isStreaming && <span className="streaming-cursor" />}
    </div>
  );
};

interface CodeBlockCardProps {
  code: string;
  language: string;
  onOpenArtifact?: (code: string, language: string, title?: string) => void;
}

const CodeBlockCard: React.FC<CodeBlockCardProps> = ({ code, language, onOpenArtifact }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isPreviewable = ['html', 'svg', 'javascript', 'js', 'jsx', 'typescript', 'ts', 'tsx', 'css'].includes(
    language.toLowerCase()
  );

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 bg-gradient-to-r from-zinc-50 via-white to-zinc-100 dark:from-zinc-900 dark:via-zinc-900/95 dark:to-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
          <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200 uppercase tracking-wider text-[11px]">
            {language || 'code'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isPreviewable && onOpenArtifact && (
            <button
              onClick={() => onOpenArtifact(code, language, `${language.toUpperCase()} Artifact`)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 text-xs transition-colors cursor-pointer"
              title="Open in interactive side-by-side Canvas / Artifacts preview"
            >
              <Code className="w-3 h-3" />
              <span>Open in Canvas</span>
            </button>
          )}

          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer text-xs"
            title="Copy code to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono text-zinc-900 dark:text-zinc-100 bg-zinc-50/70 dark:bg-zinc-950">
        <pre className="m-0 p-0">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};
