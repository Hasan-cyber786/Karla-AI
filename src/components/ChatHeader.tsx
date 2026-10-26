import React, { useState } from 'react';
import {
  PanelLeft,
  Globe,
  Brain,
  Code2,
  ChevronDown,
  Share2,
  Trash2,
  Check,
  Zap,
  Sparkles,
  Edit2,
  Loader2,
} from 'lucide-react';
import { Conversation } from '../types/chat';

interface ChatHeaderProps {
  conversation: Conversation | null;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  webSearch: boolean;
  onToggleWebSearch: () => void;
  thinking: boolean;
  onToggleThinking: () => void;
  isCanvasOpen: boolean;
  onToggleCanvas: () => void;
  onClearMessages: () => void;
  onToggleSidebar: () => void;
  hasActiveArtifact: boolean;
  onAutoSummarizeTitle?: (id: string) => Promise<string | null>;
  isSummarizingTitle?: boolean;
  onRenameConversation?: (id: string, newTitle: string) => void;
  onOpenStudio?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  conversation,
  selectedModel,
  onSelectModel,
  webSearch,
  onToggleWebSearch,
  thinking,
  onToggleThinking,
  isCanvasOpen,
  onToggleCanvas,
  onClearMessages,
  onToggleSidebar,
  hasActiveArtifact,
  onAutoSummarizeTitle,
  isSummarizingTitle = false,
  onRenameConversation,
  onOpenStudio,
}) => {
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState('');
  const [showAutoRenamedFeedback, setShowAutoRenamedFeedback] = useState(false);

  const models = [
    {
      id: 'gemini-3.8-flash',
      name: 'Gemini 3.8 Flash',
      tag: 'Recommended',
      desc: 'High intelligence, multimodal, web search & deep reasoning',
    },
    {
      id: 'gemini-3.1-flash-lite',
      name: 'Gemini 3.1 Flash Lite',
      tag: 'Ultra-Fast',
      desc: 'Lightweight, rapid responses for quick queries',
    },
  ];

  const currentModelInfo = models.find((m) => m.id === selectedModel) || models[0];

  const handleShare = () => {
    if (!conversation) return;
    const text = conversation.messages
      .map((m) => `[${m.role.toUpperCase()}]: ${m.content}`)
      .join('\n\n');
    navigator.clipboard.writeText(text);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  return (
    <header className="h-14 border-b border-zinc-800/80 bg-[#101118]/90 backdrop-blur-md px-4 flex items-center justify-between z-20 shrink-0">
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors"
          title="Toggle Navigation"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        {/* Model Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800/90 border border-zinc-800 text-xs font-semibold text-zinc-100 transition-all cursor-pointer shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>{currentModelInfo.name}</span>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          </button>

          {isModelDropdownOpen && (
            <div
              className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#161722] border border-zinc-700/80 shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
              onClick={() => setIsModelDropdownOpen(false)}
            >
              <div className="px-3 py-1.5 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                Model Intelligence
              </div>
              {models.map((m) => (
                <button
                  key={m.id}
                  onClick={() => onSelectModel(m.id)}
                  className={`w-full flex flex-col text-left p-2.5 rounded-xl transition-all ${
                    selectedModel === m.id
                      ? 'bg-indigo-600/20 border border-indigo-500/40 text-white'
                      : 'hover:bg-zinc-800/60 text-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs">{m.name}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                        m.id === 'gemini-3.8-flash'
                          ? 'bg-indigo-500/30 text-indigo-300'
                          : 'bg-emerald-500/30 text-emerald-300'
                      }`}
                    >
                      {m.tag}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-400 mt-0.5 leading-tight">{m.desc}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Conversation Title & AI Auto-Rename */}
        {conversation && (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-zinc-900/60 border border-zinc-800/60 max-w-sm group">
            {isEditingTitle ? (
              <input
                type="text"
                value={tempTitle}
                onChange={(e) => setTempTitle(e.target.value)}
                onBlur={() => {
                  if (tempTitle.trim() && onRenameConversation) {
                    onRenameConversation(conversation.id, tempTitle.trim());
                  }
                  setIsEditingTitle(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (tempTitle.trim() && onRenameConversation) {
                      onRenameConversation(conversation.id, tempTitle.trim());
                    }
                    setIsEditingTitle(false);
                  }
                  if (e.key === 'Escape') setIsEditingTitle(false);
                }}
                autoFocus
                className="bg-transparent text-xs text-white focus:outline-none w-40"
              />
            ) : (
              <span
                onClick={() => {
                  setTempTitle(conversation.title);
                  setIsEditingTitle(true);
                }}
                className="text-xs text-zinc-300 font-medium truncate cursor-pointer hover:text-white transition-colors"
                title="Click to edit title"
              >
                {conversation.title || 'Untitled Chat'}
              </span>
            )}

            {onAutoSummarizeTitle && (
              <button
                onClick={async () => {
                  const newTitle = await onAutoSummarizeTitle(conversation.id);
                  if (newTitle) {
                    setShowAutoRenamedFeedback(true);
                    setTimeout(() => setShowAutoRenamedFeedback(false), 2000);
                  }
                }}
                disabled={isSummarizingTitle}
                className="p-1 rounded-lg text-zinc-400 hover:text-indigo-300 hover:bg-zinc-800 transition-colors shrink-0"
                title="Auto-summarize conversation history and rename with AI"
              >
                {isSummarizingTitle ? (
                  <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                ) : showAutoRenamedFeedback ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Feature Toggles & Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Web Search Grounding Toggle */}
        <button
          onClick={onToggleWebSearch}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
            webSearch
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs shadow-cyan-500/20'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 border border-transparent'
          }`}
          title="Toggle Google Search Grounding for real-time web access"
        >
          <Globe className={`w-3.5 h-3.5 ${webSearch ? 'text-cyan-400' : 'text-zinc-500'}`} />
          <span className="hidden sm:inline">Web Search</span>
          {webSearch && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />}
        </button>

        {/* Deep Reasoning / Thinking Toggle */}
        <button
          onClick={onToggleThinking}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
            thinking
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-xs shadow-purple-500/20'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 border border-transparent'
          }`}
          title="Toggle Deep Reasoning mode for systematic multi-step problem solving"
        >
          <Brain className={`w-3.5 h-3.5 ${thinking ? 'text-purple-400' : 'text-zinc-500'}`} />
          <span className="hidden sm:inline">Deep Think</span>
          {thinking && <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />}
        </button>

        {/* Blackbox Studio Button */}
        {onOpenStudio && (
          <button
            onClick={onOpenStudio}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-500/15 via-purple-500/15 to-cyan-500/15 text-indigo-300 hover:text-white border border-indigo-500/30 hover:border-indigo-500/60 shadow-xs transition-all cursor-pointer"
            title="Open Blackbox AI Developer Studio"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Blackbox Studio</span>
          </button>
        )}

        {/* Canvas / Artifacts Workspace Toggle */}
        <button
          onClick={onToggleCanvas}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
            isCanvasOpen
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 border border-transparent'
          }`}
          title="Toggle interactive Canvas Workspace"
        >
          <Code2 className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Canvas</span>
          {hasActiveArtifact && !isCanvasOpen && (
            <span className="w-2 h-2 rounded-full bg-amber-400" />
          )}
        </button>

        <div className="w-px h-4 bg-zinc-800 mx-1 hidden sm:block" />

        {/* Share Copy */}
        <button
          onClick={handleShare}
          className="p-2 rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors"
          title="Copy whole conversation text"
        >
          {copiedShare ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
        </button>

        {/* Clear Thread */}
        <button
          onClick={onClearMessages}
          className="p-2 rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          title="Clear current chat messages"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
