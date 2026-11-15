import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X, MessageSquare, Pin, User } from 'lucide-react';
import { Conversation } from '../types/chat';

import karlaLogo from '../assets/images/karla_app_logo_1794739125409.jpg';

const APP_LOGO_SRC = karlaLogo;

interface ConversationSearchBarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelectConversation: (id: string) => void;
}

interface MatchResult {
  conv: Conversation;
  matchedInTitle: boolean;
  matchedInMessage: boolean;
  snippet?: string;
  snippetRole?: 'user' | 'assistant';
}

export const ConversationSearchBar: React.FC<ConversationSearchBarProps> = ({
  conversations,
  activeId,
  onSelectConversation,
}) => {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter conversations by title OR message content
  const searchResults = useMemo<MatchResult[]>(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];

    const results: MatchResult[] = [];

    for (const conv of conversations) {
      const matchedInTitle = conv.title.toLowerCase().includes(query);

      let matchedInMessage = false;
      let snippet: string | undefined;
      let snippetRole: 'user' | 'assistant' | undefined;

      for (let i = conv.messages.length - 1; i >= 0; i--) {
        const msg = conv.messages[i];
        const contentLower = msg.content.toLowerCase();
        const matchIdx = contentLower.indexOf(query);

        if (matchIdx !== -1) {
          matchedInMessage = true;
          snippetRole = msg.role;

          const start = Math.max(0, matchIdx - 25);
          const end = Math.min(msg.content.length, matchIdx + query.length + 35);
          let extracted = msg.content.substring(start, end).replace(/\n/g, ' ');
          if (start > 0) extracted = '...' + extracted;
          if (end < msg.content.length) extracted = extracted + '...';
          snippet = extracted;
          break;
        }
      }

      if (matchedInTitle || matchedInMessage) {
        results.push({
          conv,
          matchedInTitle,
          matchedInMessage,
          snippet,
          snippetRole,
        });
      }
    }

    return results;
  }, [conversations, search]);

  const renderHighlighted = (text: string, query: string) => {
    if (!query.trim()) return text;
    const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.trim().toLowerCase() ? (
        <mark key={i} className="bg-zinc-900/10 dark:bg-white/15 text-zinc-900 dark:text-white px-0.5 rounded font-semibold">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const isSearching = search.trim().length > 0;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative group">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 group-focus-within:text-zinc-900 dark:group-focus-within:text-zinc-100 transition-colors pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Search title or messages..."
          value={search}
          onFocus={() => {
            if (search.trim().length > 0) setIsOpen(true);
          }}
          onChange={(e) => {
            setSearch(e.target.value);
            setIsOpen(e.target.value.trim().length > 0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setSearch('');
              setIsOpen(false);
              inputRef.current?.blur();
            }
          }}
          className="w-36 sm:w-52 md:w-64 pl-8 pr-8 py-1.5 rounded-xl bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-500 focus:ring-1 focus:ring-zinc-900 dark:focus:ring-zinc-500 shadow-xs transition-all"
        />

        {search && (
          <button
            onClick={() => {
              setSearch('');
              setIsOpen(false);
              inputRef.current?.focus();
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Floating Search Results Dropdown */}
      {isOpen && isSearching && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 max-h-[420px] flex flex-col rounded-2xl bg-gradient-to-b from-white via-zinc-50 to-zinc-100 dark:from-zinc-900 dark:via-zinc-950 dark:to-black border border-zinc-200 dark:border-zinc-800 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Summary Header */}
          <div className="px-3.5 py-2.5 flex items-center justify-between text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 shrink-0">
            <span className="flex items-center gap-1.5 text-zinc-900 dark:text-zinc-100">
              <Search className="w-3 h-3 text-zinc-700 dark:text-zinc-300" />
              <span>
                {searchResults.length} {searchResults.length === 1 ? 'chat found' : 'chats found'}
              </span>
            </span>
            <button
              onClick={() => {
                setSearch('');
                setIsOpen(false);
              }}
              className="text-[10px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Clear filter
            </button>
          </div>

          {/* Results List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {searchResults.length > 0 ? (
              searchResults.map(({ conv, matchedInTitle, matchedInMessage, snippet, snippetRole }) => {
                const isActive = conv.id === activeId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      onSelectConversation(conv.id);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left flex flex-col p-2.5 rounded-xl transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-zinc-900 border border-zinc-900 dark:border-zinc-400 text-zinc-900 dark:text-white shadow-xs'
                        : 'bg-white/75 dark:bg-zinc-900/60 hover:bg-white dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <div className="flex items-center gap-2 overflow-hidden flex-1">
                        <MessageSquare
                          className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-zinc-900 dark:text-white' : 'text-zinc-500 dark:text-zinc-400'}`}
                        />
                        <span className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                          {matchedInTitle ? renderHighlighted(conv.title, search) : conv.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {conv.isPinned && <Pin className="w-3 h-3 text-zinc-700 dark:text-zinc-300 fill-current" />}
                        {matchedInMessage && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                            Message match
                          </span>
                        )}
                      </div>
                    </div>

                    {snippet && (
                      <div className="mt-1.5 pt-1.5 border-t border-zinc-200/80 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400 flex items-start gap-1.5 leading-relaxed font-sans w-full">
                        {snippetRole === 'user' ? (
                          <User className="w-3 h-3 text-zinc-500 dark:text-zinc-400 mt-0.5 shrink-0" />
                        ) : (
                          <img
                            src={APP_LOGO_SRC}
                            alt="Karla"
                            referrerPolicy="no-referrer"
                            className="w-3.5 h-3.5 rounded object-cover mt-0.5 shrink-0"
                          />
                        )}
                        <div className="line-clamp-2 italic text-zinc-500 dark:text-zinc-400">
                          {renderHighlighted(snippet, search)}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-8 text-center space-y-2">
                <div className="w-8 h-8 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center mx-auto text-zinc-500 dark:text-zinc-400">
                  <Search className="w-4 h-4" />
                </div>
                <p className="text-xs text-zinc-800 dark:text-zinc-200 font-medium">No conversations found</p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-[220px] mx-auto leading-relaxed">
                  No chats matched &quot;{search}&quot; in title or message content.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
