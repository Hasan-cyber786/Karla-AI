import React, { useState } from 'react';
import { Globe, ExternalLink, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { GroundingMetadata } from '../types/chat';

interface GroundingSourcesProps {
  metadata?: GroundingMetadata;
}

export const GroundingSources: React.FC<GroundingSourcesProps> = ({ metadata }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!metadata) return null;

  const chunks = metadata.groundingChunks || [];
  const webChunks = chunks
    .filter((c) => c.web?.uri)
    .map((c) => ({
      title: c.web?.title || new URL(c.web?.uri || '').hostname,
      uri: c.web?.uri || '',
    }));

  const searchQueries = metadata.webSearchQueries || [];

  if (webChunks.length === 0 && searchQueries.length === 0) {
    return null;
  }

  // Deduplicate sources by URI
  const uniqueSources = Array.from(new Map(webChunks.map((item) => [item.uri, item])).values());

  return (
    <div className="my-3 text-xs rounded-xl border border-indigo-500/20 bg-indigo-950/20 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3.5 py-2 hover:bg-indigo-900/20 transition-colors text-indigo-200"
      >
        <div className="flex items-center gap-2">
          <Globe className="w-3.5 h-3.5 text-indigo-400" />
          <span className="font-medium">
            Search Grounded ({uniqueSources.length} {uniqueSources.length === 1 ? 'source' : 'sources'})
          </span>
          {searchQueries.length > 0 && (
            <span className="hidden sm:inline-block text-indigo-300/70 truncate max-w-xs">
              • &quot;{searchQueries[0]}&quot;
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-indigo-300">
          <span>{isOpen ? 'Hide' : 'View sources'}</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </div>
      </button>

      {isOpen && (
        <div className="px-3.5 py-2.5 border-t border-indigo-500/15 bg-black/20 space-y-2">
          {searchQueries.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap text-zinc-400">
              <Search className="w-3 h-3 text-zinc-500" />
              <span className="text-[11px] font-mono text-zinc-500">Searched:</span>
              {searchQueries.map((q, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-full bg-zinc-800/80 text-zinc-300 text-[11px] font-mono border border-zinc-700/50"
                >
                  {q}
                </span>
              ))}
            </div>
          )}

          {uniqueSources.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
              {uniqueSources.map((source, i) => {
                let domain = '';
                try {
                  domain = new URL(source.uri).hostname.replace('www.', '');
                } catch {
                  domain = source.title;
                }

                return (
                  <a
                    key={i}
                    href={source.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 transition-all group"
                  >
                    <div className="truncate flex-1">
                      <div className="font-medium text-xs text-zinc-200 group-hover:text-indigo-300 truncate">
                        {source.title}
                      </div>
                      <div className="text-[10px] text-zinc-500 truncate">{domain}</div>
                    </div>
                    <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-indigo-400 shrink-0" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
