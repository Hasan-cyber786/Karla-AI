import React, { useState } from 'react';
import {
  Plus,
  MessageSquare,
  Pin,
  Trash2,
  Edit2,
  Sparkles,
  Settings,
  MoreVertical,
  Download,
  PanelLeftClose,
  ChevronRight,
  Loader2,
  Crown,
  LogIn,
  LogOut,
  Plug,
} from 'lucide-react';
import { Conversation } from '../types/chat';
import { useAuthPlan } from '../contexts/AuthPlanContext';

import karlaLogo from '../assets/images/karla_app_logo_1794739125409.jpg';

const APP_LOGO_SRC = karlaLogo;

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onTogglePinConversation: (id: string) => void;
  onOpenTemplates: () => void;
  onOpenPlugins?: () => void;
  enabledPluginCount?: number;
  onOpenSettings: () => void;
  onAutoSummarizeTitle?: (id: string) => Promise<string | null>;
  summarizingTitleId?: string | null;
  isOpen: boolean;
  onToggleSidebar: () => void;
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
  onOpenPlugins,
  enabledPluginCount = 0,
  onOpenSettings,
  onAutoSummarizeTitle,
  summarizingTitleId,
  isOpen,
  onToggleSidebar,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const {
    user,
    activePlan,
    messagesUsed,
    messageLimit,
    remainingMessages,
    openAuthModal,
    openUpgradeModal,
    signOutUser,
  } = useAuthPlan();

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
        .map((m) => `### ${m.role === 'user' ? 'User' : 'Karla'}\n\n${m.content}\n\n`)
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

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onToggleSidebar}
          className="fixed inset-0 z-40 bg-black/30 dark:bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 flex flex-col w-72 bg-gradient-to-b from-white/95 via-zinc-50/90 to-zinc-100/95 dark:from-zinc-950/95 dark:via-zinc-900/95 dark:to-zinc-950/95 backdrop-blur-2xl border-r border-zinc-200/80 dark:border-zinc-800/80 shadow-[8px_0_30px_rgba(0,0,0,0.04)] dark:shadow-[8px_0_30px_rgba(0,0,0,0.45)] transition-all duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:-ml-72'
        }`}
      >
        {/* Sidebar Header & Brand */}
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-zinc-200/70 dark:border-zinc-800/70 bg-white/60 dark:bg-zinc-950/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <img
              src={APP_LOGO_SRC}
              alt="Karla Logo"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-xl object-cover border border-zinc-200 dark:border-zinc-700 shadow-xs shrink-0"
            />
            <div>
              <div className="font-bold text-sm text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-1.5">
                <span>Karla</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 uppercase">
                  {activePlan === 'guest' ? 'TRIAL' : activePlan}
                </span>
              </div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Advanced AI Platform</div>
            </div>
          </div>

          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Top Controls: Actions */}
        <div className="p-3 space-y-2 border-b border-zinc-200/70 dark:border-zinc-800/70 shrink-0">

          {/* New Chat & Templates buttons */}
          <button
            onClick={onNewChat}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 dark:from-white dark:via-zinc-100 dark:to-zinc-200 hover:brightness-110 text-white dark:text-zinc-950 font-semibold text-xs shadow-md shadow-zinc-900/15 dark:shadow-black/40 border border-zinc-800 dark:border-zinc-200 transition-all cursor-pointer group"
          >
            <Plus className="w-4 h-4 transition-transform group-hover:rotate-90" />
            <span>New Conversation</span>
          </button>

          <button
            onClick={onOpenTemplates}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-xs font-medium transition-all cursor-pointer shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span>Prompt Templates</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
          </button>

          {onOpenPlugins && (
            <button
              type="button"
              onClick={onOpenPlugins}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-xs font-medium transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-2">
                <Plug className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
                <span>Plugins</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {enabledPluginCount}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
              </div>
            </button>
          )}
        </div>

        {/* Conversations History List */}
        <div className="flex-1 overflow-y-auto px-2 space-y-4 py-3 text-xs">
          {/* Pinned Section */}
          {pinned.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                <Pin className="w-3 h-3 text-zinc-600 dark:text-zinc-400" />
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
              <div className="px-2.5 py-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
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
              <div className="px-2.5 py-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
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
              <div className="px-2.5 py-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Older
              </div>
              <div className="space-y-0.5 mt-1">
                {olderChats.map((conv) => renderChatItem(conv))}
              </div>
            </div>
          )}

          {conversations.length === 0 && (
            <div className="px-3 py-8 text-center text-zinc-500 dark:text-zinc-400 text-xs">
              No conversations yet. Start a new chat!
            </div>
          )}
        </div>

        {/* Sidebar Footer: Account, Usage Quota, Upgrade & Settings */}
        <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 bg-gradient-to-b from-white/70 to-zinc-100/90 dark:from-zinc-900/70 dark:to-zinc-950/90 shrink-0 space-y-2.5">
          {/* Account & Plan Card */}
          <div className="p-2.5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-zinc-200/90 dark:border-zinc-800 shadow-2xs space-y-2">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      className="w-7 h-7 rounded-full object-cover border border-zinc-300 dark:border-zinc-700 shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center text-[11px] font-bold shrink-0">
                      {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {user.displayName || 'Account'}
                    </div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      {activePlan === 'free'
                        ? `${messagesUsed}/${messageLimit} messages today`
                        : `${activePlan.toUpperCase()} • Unlimited`}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => signOutUser()}
                  className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">Guest Trial</span>
                  <span className="text-zinc-600 dark:text-zinc-400 font-mono">
                    {remainingMessages} left
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-zinc-700 to-zinc-900 dark:from-zinc-300 dark:to-white transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        messageLimit ? (messagesUsed / messageLimit) * 100 : 0
                      )}%`,
                    }}
                  />
                </div>
                <button
                  onClick={() => openAuthModal('manual')}
                  className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-[11px] font-semibold transition-all cursor-pointer shadow-xs"
                >
                  <LogIn className="w-3.5 h-3.5 text-zinc-200 dark:text-zinc-800" />
                  <span>Sign In</span>
                </button>
              </div>
            )}

            {user && activePlan === 'free' && messageLimit !== null && (
              <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-zinc-700 to-zinc-900 dark:from-zinc-300 dark:to-white transition-all duration-300"
                  style={{ width: `${Math.min(100, (messagesUsed / messageLimit) * 100)}%` }}
                />
              </div>
            )}

            <button
              onClick={() => openUpgradeModal('manual')}
              className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-zinc-100 via-white to-zinc-100 dark:from-zinc-800 dark:via-zinc-800/80 dark:to-zinc-800 hover:from-zinc-200/80 hover:to-zinc-100 dark:hover:from-zinc-700 dark:hover:to-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300/90 dark:border-zinc-700 text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
            >
              <Crown className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span>
                {activePlan === 'pro' || activePlan === 'max'
                  ? `Manage ${activePlan.toUpperCase()} Plan`
                  : 'Upgrade'}
              </span>
            </button>
          </div>

          <button
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-white/80 dark:hover:bg-zinc-800/80 text-xs font-medium transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Settings className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
              <span>Settings</span>
            </div>
            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">v2.4</span>
          </button>
        </div>
      </aside>
    </>
  );

  // Render normal conversation item
  function renderChatItem(conv: Conversation) {
    const isActive = conv.id === activeId;
    const isEditing = editingId === conv.id;
    const isMenuOpen = menuOpenId === conv.id;

    if (isEditing) {
      return (
        <div key={conv.id} className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-400 dark:border-zinc-600 shadow-xs">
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
            className="w-full bg-transparent text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none"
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
              className="p-1 rounded text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
              title="Auto-generate title from conversation history"
            >
              {summarizingTitleId === conv.id ? (
                <Loader2 className="w-3 h-3 animate-spin text-zinc-600 dark:text-zinc-300" />
              ) : (
                <Sparkles className="w-3 h-3 text-amber-500 dark:text-amber-400" />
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
            ? 'bg-white dark:bg-zinc-800/90 text-zinc-950 dark:text-white font-semibold shadow-xs border border-zinc-200/90 dark:border-zinc-700'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-white/70 dark:hover:bg-zinc-800/50 border border-transparent'
        }`}
        onClick={() => onSelectConversation(conv.id)}
      >
        <div className="flex items-center gap-2 overflow-hidden flex-1 mr-1">
          {isSummarizingThis ? (
            <Loader2 className="w-3.5 h-3.5 shrink-0 text-zinc-600 dark:text-zinc-300 animate-spin" />
          ) : (
            <MessageSquare
              className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-zinc-900 dark:text-white' : 'text-zinc-400 dark:text-zinc-500'}`}
            />
          )}
          <span className="truncate text-xs">
            {isSummarizingThis ? (
              <span className="text-zinc-500 dark:text-zinc-400 italic">Summarizing title...</span>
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
            className={`p-1 rounded hover:bg-zinc-200/70 dark:hover:bg-zinc-700 text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white ${
              conv.isPinned ? 'text-zinc-900 dark:text-white' : ''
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
              className="p-1 rounded hover:bg-zinc-200/70 dark:hover:bg-zinc-700 text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              title="More actions"
            >
              <MoreVertical className="w-3 h-3" />
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs"
              >
                {onAutoSummarizeTitle && (
                  <button
                    onClick={async () => {
                      setMenuOpenId(null);
                      await onAutoSummarizeTitle(conv.id);
                    }}
                    disabled={isSummarizingThis}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left font-medium"
                  >
                    <Sparkles className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                    <span>Auto-Title with AI</span>
                  </button>
                )}
                <button
                  onClick={() => startEditing(conv)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
                >
                  <Edit2 className="w-3 h-3 text-zinc-500 dark:text-zinc-400" />
                  Rename
                </button>
                <button
                  onClick={() => exportConversation(conv)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
                >
                  <Download className="w-3 h-3 text-zinc-500 dark:text-zinc-400" />
                  Export .MD
                </button>
                <button
                  onClick={() => {
                    onDeleteConversation(conv.id);
                    setMenuOpenId(null);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-left"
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
