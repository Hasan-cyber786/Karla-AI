import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Plus,
  MessageSquare,
  Search,
  X,
  Pin,
  Trash2,
  Edit2,
  Sparkles,
  Settings,
  MoreVertical,
  Download,
  PanelLeftClose,
  ChevronRight,
  Bot,
  FileText,
  User,
  Loader2,
} from 'lucide-react';
import { Conversation } from '../types/chat';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onTogglePinConversation: (id: string) => void;
  onOpenTemplates: () => void;
  onOpenSettings: () => void;
  onAutoSummarizeTitle?: (id: string) => Promise<string | null>;
  summarizingTitleId?: string | null;
  isOpen: boolean;
  onToggleSidebar: () => void;
}

interface MatchResult {
  conv: Conversation;
  matchedInTitle: boolean;
  matchedInMessage: boolean;
  snippet?: string;
  snippetRole?: 'user' | 'assistant';
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onRenameConversation,
  onTogglePinConversation,
  onOpenTemplates,
  onOpenSettings,
  onAutoSummarizeTitle,
  summarizingTitleId,
  isOpen,
  onToggleSidebar,
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Global keyboard shortcut to focus search: Cmd/Ctrl + K or /
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // If user presses Cmd/Ctrl + K or / (while not already in an input/textarea)
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === '/' && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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

      // Search through messages in chronological order (or reverse to find most recent)
      for (let i = conv.messages.length - 1; i >= 0; i--) {
        const msg = conv.messages[i];
        const contentLower = msg.content.toLowerCase();
        const matchIdx = contentLower.indexOf(query);

        if (matchIdx !== -1) {
          matchedInMessage = true;
          snippetRole = msg.role;

          // Extract a 60-character context window around the match
          const start = Math.max(0, matchIdx - 25);
          const end = Math.min(msg.content.length, matchIdx + query.length + 35);
          let extracted = msg.content.substring(start, end).replace(/\n/g, ' ');
          if (start > 0) extracted = '...' + extracted;
          if (end < msg.content.length) extracted = extracted + '...';
          snippet = extracted;
          break; // Grab the most recent matching message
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

  const isSearching = search.trim().length > 0;

  // Unsearched grouped conversations
  const pinned = conversations.filter((c) => c.isPinned);
  const unpinned = conversations.filter((c) => !c.isPinned);

  const now = Date.now();
  const ONE_DAY = 24 * 60 * 60 * 1000;
  const SEVEN_DAYS = 7 * ONE_DAY;

  const todayChats = unpinned.filter((c) => now - c.updatedAt < ONE_DAY);
  const previous7DaysChats = unpinned.filter(
    (c) => now - c.updatedAt >= ONE_DAY && now - c.updatedAt < SEVEN_DAYS
  );
  const olderChats = unpinned.filter((c) => now - c.updatedAt >= SEVEN_DAYS);

  const startEditing = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditTitle(conv.title);
    setMenuOpenId(null);
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      onRenameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const exportConversation = (conv: Conversation) => {
    const markdown = `# ${conv.title}\n\n*Created: ${new Date(conv.createdAt).toLocaleString()}*\n\n---\n\n` +
      conv.messages
        .map((m) => `### ${m.role === 'user' ? 'User' : 'Chat AI'}\n\n${m.content}\n\n`)
        .join('\n');

    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${conv.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setMenuOpenId(null);
  };

  // Helper to highlight matching keyword
  const renderHighlighted = (text: string, query: string) => {
    if (!query) return text;
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="bg-indigo-500/30 text-indigo-200 px-0.5 rounded font-semibold">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onToggleSidebar}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 flex flex-col w-72 bg-[#101118] border-r border-zinc-800/80 transition-all duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:-ml-72'
        }`}
      >
        {/* Sidebar Header & Brand */}
        <div className="p-3.5 flex items-center justify-between border-b border-zinc-800/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm text-zinc-100 tracking-tight flex items-center gap-1.5">
                <span>Chat AI</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  PRO
                </span>
              </div>
              <div className="text-[10px] text-zinc-400">Advanced AI Platform</div>
            </div>
          </div>

          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 transition-colors"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Top Controls: Search Bar & Actions */}
        <div className="p-3 space-y-2 border-b border-zinc-800/40 shrink-0">
          {/* Enhanced Search Bar at the very top of Sidebar */}
          <div className="relative group">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-indigo-400 transition-colors pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search title or messages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearch('');
                  searchInputRef.current?.blur();
                }
              }}
              className="w-full pl-9 pr-14 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800/90 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-inner transition-all"
            />

            {/* Clear Button or Keyboard Shortcut hint */}
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {search ? (
                <button
                  onClick={() => {
                    setSearch('');
                    searchInputRef.current?.focus();
                  }}
                  className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
                  title="Clear search (Esc)"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[9px] bg-zinc-800/80 text-zinc-400 rounded border border-zinc-700/60 font-mono">
                  ⌘K
                </kbd>
              )}
            </div>
          </div>

          {/* New Chat & Templates buttons */}
          <button
            onClick={onNewChat}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 transition-transform group-hover:rotate-90" />
              <span>New Conversation</span>
            </div>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] bg-indigo-700/60 rounded font-mono text-indigo-200">
              Ctrl+N
            </kbd>
          </button>

          <button
            onClick={onOpenTemplates}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 border border-zinc-800/80 text-xs font-medium transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Prompt Templates</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
          </button>
        </div>

        {/* Conversations History List */}
        <div className="flex-1 overflow-y-auto px-2 space-y-4 py-3 text-xs">
          {/* SEARCH ACTIVE STATE */}
          {isSearching ? (
            <div>
              {/* Search Results Summary Header */}
              <div className="px-2.5 pb-2 flex items-center justify-between text-[11px] font-semibold text-zinc-400 border-b border-zinc-800/50 mb-2">
                <span className="flex items-center gap-1.5 text-indigo-300">
                  <Search className="w-3 h-3 text-indigo-400" />
                  <span>
                    {searchResults.length} {searchResults.length === 1 ? 'chat found' : 'chats found'}
                  </span>
                </span>
                <button
                  onClick={() => setSearch('')}
                  className="text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  Clear filter
                </button>
              </div>

              {/* Matching Items List */}
              {searchResults.length > 0 ? (
                <div className="space-y-1">
                  {searchResults.map((match) => renderSearchMatchItem(match))}
                </div>
              ) : (
                <div className="px-3 py-10 text-center space-y-2">
                  <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto text-zinc-500">
                    <Search className="w-4 h-4" />
                  </div>
                  <p className="text-xs text-zinc-300 font-medium">No conversations found</p>
                  <p className="text-[11px] text-zinc-500 max-w-[200px] mx-auto leading-relaxed">
                    No chats matched &quot;{search}&quot; in title or message content.
                  </p>
                  <button
                    onClick={() => setSearch('')}
                    className="mt-2 px-3 py-1 rounded-lg bg-zinc-850 hover:bg-zinc-800 text-indigo-400 text-xs font-medium transition-colors border border-zinc-700/60"
                  >
                    Clear Search
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* DEFAULT CHRONOLOGICAL GROUPED CHATS */
            <>
              {/* Pinned Section */}
              {pinned.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Pin className="w-3 h-3 text-indigo-400" />
                    <span>Pinned</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {pinned.map((conv) => renderChatItem(conv))}
                  </div>
                </div>
              )}

              {/* Today Section */}
              {todayChats.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                    Today
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {todayChats.map((conv) => renderChatItem(conv))}
                  </div>
                </div>
              )}

              {/* Previous 7 Days Section */}
              {previous7DaysChats.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                    Previous 7 Days
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {previous7DaysChats.map((conv) => renderChatItem(conv))}
                  </div>
                </div>
              )}

              {/* Older Section */}
              {olderChats.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                    Older
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {olderChats.map((conv) => renderChatItem(conv))}
                  </div>
                </div>
              )}

              {conversations.length === 0 && (
                <div className="px-3 py-8 text-center text-zinc-500 text-xs">
                  No conversations yet. Start a new chat!
                </div>
              )}
            </>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-zinc-800/80 bg-[#0d0e14] shrink-0">
          <button
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 text-xs font-medium transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <Settings className="w-4 h-4 text-zinc-400" />
              <span>Settings</span>
            </div>
            <span className="text-[10px] text-zinc-500 font-mono">v2.4</span>
          </button>
        </div>
      </aside>
    </>
  );

  // Render individual search result item with matching snippet & metadata
  function renderSearchMatchItem(match: MatchResult) {
    const { conv, matchedInTitle, matchedInMessage, snippet, snippetRole } = match;
    const isActive = conv.id === activeId;

    return (
      <div
        key={conv.id}
        className={`group relative flex flex-col p-2.5 rounded-xl transition-all cursor-pointer ${
          isActive
            ? 'bg-zinc-800/90 border border-indigo-500/40 text-white shadow-xs'
            : 'bg-zinc-900/50 hover:bg-zinc-800/60 border border-zinc-800/60 text-zinc-300'
        }`}
        onClick={() => onSelectConversation(conv.id)}
      >
        {/* Title & Badges */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 overflow-hidden flex-1">
            <MessageSquare
              className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-indigo-400' : 'text-zinc-500'}`}
            />
            <span className="truncate text-xs font-medium text-zinc-100">
              {matchedInTitle ? renderHighlighted(conv.title, search) : conv.title}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {conv.isPinned && <Pin className="w-3 h-3 text-indigo-400 fill-current" />}
            {matchedInMessage && (
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Message match
              </span>
            )}
          </div>
        </div>

        {/* Snippet preview if match was inside message text */}
        {snippet && (
          <div className="mt-1.5 pt-1.5 border-t border-zinc-800/60 text-[11px] text-zinc-400 flex items-start gap-1.5 leading-relaxed font-sans">
            {snippetRole === 'user' ? (
              <User className="w-3 h-3 text-zinc-500 mt-0.5 shrink-0" />
            ) : (
              <Bot className="w-3 h-3 text-indigo-400 mt-0.5 shrink-0" />
            )}
            <div className="line-clamp-2 italic text-zinc-400">
              {renderHighlighted(snippet, search)}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Render normal conversation item
  function renderChatItem(conv: Conversation) {
    const isActive = conv.id === activeId;
    const isEditing = editingId === conv.id;
    const isMenuOpen = menuOpenId === conv.id;

    if (isEditing) {
      return (
        <div key={conv.id} className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-zinc-800/90 border border-indigo-500/50">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={() => handleSaveRename(conv.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveRename(conv.id);
              if (e.key === 'Escape') setEditingId(null);
            }}
            autoFocus
            className="w-full bg-transparent text-xs text-white focus:outline-none"
          />
          {onAutoSummarizeTitle && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={async () => {
                const newTitle = await onAutoSummarizeTitle(conv.id);
                if (newTitle) {
                  setEditTitle(newTitle);
                  onRenameConversation(conv.id, newTitle);
                  setEditingId(null);
                }
              }}
              disabled={summarizingTitleId === conv.id}
              className="p-1 rounded text-indigo-400 hover:text-indigo-200 hover:bg-zinc-700/60 transition-colors shrink-0"
              title="Auto-generate title from conversation history"
            >
              {summarizingTitleId === conv.id ? (
                <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
              ) : (
                <Sparkles className="w-3 h-3 text-indigo-400" />
              )}
            </button>
          )}
        </div>
      );
    }

    const isSummarizingThis = summarizingTitleId === conv.id;

    return (
      <div
        key={conv.id}
        className={`group relative flex items-center justify-between px-2.5 py-2 rounded-xl transition-all cursor-pointer ${
          isActive
            ? 'bg-zinc-800/90 text-white font-medium shadow-xs border border-zinc-700/60'
            : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
        }`}
        onClick={() => onSelectConversation(conv.id)}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-1">
          {isSummarizingThis ? (
            <Loader2 className="w-3.5 h-3.5 shrink-0 text-indigo-400 animate-spin" />
          ) : (
            <MessageSquare
              className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-indigo-400' : 'text-zinc-500'}`}
            />
          )}
          <span className="truncate text-xs">
            {isSummarizingThis ? (
              <span className="text-indigo-300 italic">Summarizing title...</span>
            ) : (
              conv.title || 'Untitled Chat'
            )}
          </span>
        </div>

        {/* Hover / Active Actions */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onTogglePinConversation(conv.id);
            }}
            className={`p-1 rounded hover:bg-zinc-700/60 text-zinc-400 hover:text-white ${
              conv.isPinned ? 'text-indigo-400' : ''
            }`}
            title={conv.isPinned ? 'Unpin chat' : 'Pin chat'}
          >
            <Pin className="w-3 h-3 fill-current" />
          </button>

          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpenId(isMenuOpen ? null : conv.id);
              }}
              className="p-1 rounded hover:bg-zinc-700/60 text-zinc-400 hover:text-white"
              title="More actions"
            >
              <MoreVertical className="w-3 h-3" />
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-[#1c1d29] border border-zinc-700/80 shadow-xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs"
              >
                {onAutoSummarizeTitle && (
                  <button
                    onClick={async () => {
                      setMenuOpenId(null);
                      await onAutoSummarizeTitle(conv.id);
                    }}
                    disabled={isSummarizingThis}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-indigo-300 hover:bg-indigo-950/40 text-left font-medium"
                  >
                    <Sparkles className="w-3 h-3 text-indigo-400" />
                    <span>Auto-Title with AI</span>
                  </button>
                )}
                <button
                  onClick={() => startEditing(conv)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-zinc-300 hover:bg-zinc-800 text-left"
                >
                  <Edit2 className="w-3 h-3 text-zinc-400" />
                  Rename
                </button>
                <button
                  onClick={() => exportConversation(conv)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-zinc-300 hover:bg-zinc-800 text-left"
                >
                  <Download className="w-3 h-3 text-zinc-400" />
                  Export .MD
                </button>
                <button
                  onClick={() => {
                    onDeleteConversation(conv.id);
                    setMenuOpenId(null);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-rose-400 hover:bg-rose-500/10 text-left"
                >
                  <Trash2 className="w-3 h-3" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
};
