import React, { useState, useEffect, useRef } from 'react';
import {
  getStoredConversations,
  saveConversations,
  getStoredActiveId,
  saveActiveId,
  getStoredSettings,
  saveSettings,
  createStarterConversation,
} from './lib/storage';
import { Conversation, Message, Attachment, AppSettings, PromptTemplate, BlackboxDevMode } from './types/chat';
import { Sidebar } from './components/Sidebar';
import { ChatHeader } from './components/ChatHeader';
import { ChatInput } from './components/ChatInput';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { CodeArtifactViewer } from './components/CodeArtifactViewer';
import { GroundingSources } from './components/GroundingSources';
import { AudioVoicePlayer } from './components/AudioVoicePlayer';
import { EmptyChatHero } from './components/EmptyChatHero';
import { PromptTemplatesModal } from './components/PromptTemplatesModal';
import { SettingsModal } from './components/SettingsModal';
import { BlackboxStudioModal } from './components/BlackboxStudioModal';
import {
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  User,
  Bot,
  Brain,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
} from 'lucide-react';

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() => getStoredConversations());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const saved = getStoredActiveId();
    const list = getStoredConversations();
    if (saved && list.some((c) => c.id === saved)) return saved;
    return list.length > 0 ? list[0].id : null;
  });

  const [settings, setSettings] = useState<AppSettings>(() => getStoredSettings());
  const [selectedModel, setSelectedModel] = useState<string>(settings.defaultModel);
  const [webSearch, setWebSearch] = useState<boolean>(settings.enableWebSearch);
  const [thinking, setThinking] = useState<boolean>(settings.enableThinking);

  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);

  // Side-by-side Artifact / Canvas state
  const [activeArtifact, setActiveArtifact] = useState<{
    title: string;
    code: string;
    language: string;
  } | null>(null);
  const [isCanvasOpen, setIsCanvasOpen] = useState<boolean>(false);

  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [summarizingTitleId, setSummarizingTitleId] = useState<string | null>(null);

  // Blackbox AI Developer Mode state
  const [blackboxMode, setBlackboxMode] = useState<BlackboxDevMode>('general');
  const [targetLanguage, setTargetLanguage] = useState<string>('Auto');
  const [isStudioModalOpen, setIsStudioModalOpen] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatScrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Persist conversations
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  // Persist active ID
  useEffect(() => {
    if (activeId) {
      saveActiveId(activeId);
    }
  }, [activeId]);

  // Persist settings
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);


  const currentConversation = conversations.find((c) => c.id === activeId) || null;

  // Auto scroll to bottom during streaming or when new messages arrive
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
  };

  useEffect(() => {
    scrollToBottom('smooth');
  }, [currentConversation?.messages.length, isStreaming]);

  // Create new conversation
  const handleNewChat = () => {
    const newChat: Conversation = {
      id: 'chat-' + Date.now(),
      title: 'New Conversation',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      model: selectedModel,
      messages: [],
    };
    setConversations((prev) => [newChat, ...prev]);
    setActiveId(newChat.id);
  };

  // Select conversation
  const handleSelectConversation = (id: string) => {
    if (isStreaming) {
      handleStopStreaming();
    }
    setActiveId(id);
    // On small screen auto close sidebar
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  // Delete conversation
  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const starter = createStarterConversation();
        setActiveId(starter.id);
        return [starter];
      }
      if (activeId === id) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  };

  // Rename conversation
  const handleRenameConversation = (id: string, newTitle: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: newTitle, updatedAt: Date.now() } : c))
    );
  };

  // Pin toggle
  const handleTogglePin = (id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  // Clear messages in current conversation
  const handleClearMessages = () => {
    if (!activeId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeId ? { ...c, messages: [], updatedAt: Date.now() } : c))
    );
    setActiveArtifact(null);
    setIsCanvasOpen(false);
  };

  // Stop streaming
  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  // Send message
  const handleSendMessage = async (
    text: string,
    attachments?: Attachment[],
    overrideMode?: BlackboxDevMode,
    overrideLang?: string
  ) => {
    if (!activeId) {
      handleNewChat();
      return;
    }

    const effectiveMode = overrideMode || blackboxMode;
    const effectiveLang = overrideLang || targetLanguage;

    const userMessage: Message = {
      id: 'msg-user-' + Date.now(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
      attachments,
    };

    const assistantMessageId = 'msg-asst-' + (Date.now() + 1);
    const initialAssistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isStreaming: true,
      modelUsed: selectedModel,
    };

    const targetConv = currentConversation;
    const isFirstUserMessage = !targetConv || targetConv.messages.length === 0;

    // Update conversation with user message and streaming placeholder
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === activeId) {
          return {
            ...c,
            updatedAt: Date.now(),
            messages: [...c.messages, userMessage, initialAssistantMessage],
          };
        }
        return c;
      })
    );

    // Auto-generate title if this is the first message
    if (isFirstUserMessage) {
      generateTitleForChat(activeId, text);
    } else {
      // Check if user is requesting a rename of the chat
      const isRenameRequest = /(?:rename|give|change|update).*(?:chat|conversation|title)|(?:summarize.*title)|(?:suggest.*title)/i.test(text);
      if (isRenameRequest && targetConv && targetConv.messages.length > 0) {
        handleAutoSummarizeTitle(activeId);
      }
    }

    // Call streaming API
    await streamResponse(
      activeId,
      assistantMessageId,
      [...(targetConv?.messages || []), userMessage],
      effectiveMode,
      effectiveLang
    );
  };

  // Regenerate last response
  const handleRegenerate = async (messageIndex: number) => {
    if (!currentConversation || isStreaming || !activeId) return;
    const historyToKeep = currentConversation.messages.slice(0, messageIndex);

    const assistantMessageId = 'msg-asst-' + Date.now();
    const initialAssistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isStreaming: true,
      modelUsed: selectedModel,
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === activeId) {
          return {
            ...c,
            updatedAt: Date.now(),
            messages: [...historyToKeep, initialAssistantMessage],
          };
        }
        return c;
      })
    );

    await streamResponse(activeId, assistantMessageId, historyToKeep);
  };

  // Generate conversation title via Gemini
  const generateTitleForChat = async (convId: string, promptText: string) => {
    try {
      const res = await fetch('/api/chat/title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptText }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.title) {
          setConversations((prev) =>
            prev.map((c) => (c.id === convId ? { ...c, title: data.title } : c))
          );
        }
      }
    } catch (err) {
      console.error('Failed to auto-generate title:', err);
    }
  };

  // Lightweight LLM call to summarize conversation history and update chat title
  const handleAutoSummarizeTitle = async (convId: string): Promise<string | null> => {
    const targetConv = conversations.find((c) => c.id === convId);
    if (!targetConv || targetConv.messages.length === 0) return null;

    try {
      setSummarizingTitleId(convId);
      const res = await fetch('/api/chat/summarize-title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: targetConv.messages,
          currentTitle: targetConv.title,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.title) {
          handleRenameConversation(convId, data.title);
          return data.title;
        }
      }
    } catch (err) {
      console.error('Failed to auto-summarize title:', err);
    } finally {
      setSummarizingTitleId(null);
    }
    return null;
  };

  // Stream response engine
  const streamResponse = async (
    convId: string,
    messageId: string,
    messageHistory: Message[],
    mode?: BlackboxDevMode,
    lang?: string
  ) => {
    setIsStreaming(true);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const effectiveMode = mode || blackboxMode;
    const effectiveLang = lang || targetLanguage;

    let accumulatedContent = '';
    let accumulatedGrounding: any = null;

    try {
      // Map history for backend Gemini API
      const formattedMessages = messageHistory.map((m) => ({
        role: m.role,
        text: m.content,
        attachments: m.attachments?.map((a) => ({
          mimeType: a.mimeType,
          data: a.data,
          name: a.name,
        })),
      }));

      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: formattedMessages,
          systemInstruction: settings.systemInstruction,
          model: selectedModel,
          webSearch: webSearch,
          thinking: thinking,
          temperature: settings.temperature,
          blackboxMode: effectiveMode,
          targetLanguage: effectiveLang,
        }),
        signal: abortController.signal,
      });

      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}: ${res.statusText}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('ReadableStream not supported');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const jsonStr = trimmed.substring(6);
          if (jsonStr === '[DONE]') break;

          try {
            const data = JSON.parse(jsonStr);
            if (data.error) {
              accumulatedContent += `\n\n*Error: ${data.error}*`;
            } else {
              if (data.text) {
                accumulatedContent += data.text;
              }
              if (data.groundingMetadata) {
                accumulatedGrounding = data.groundingMetadata;
              }
            }

            // Update UI message in state
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id === convId) {
                  return {
                    ...c,
                    messages: c.messages.map((m) => {
                      if (m.id === messageId) {
                        return {
                          ...m,
                          content: accumulatedContent,
                          groundingMetadata: accumulatedGrounding || m.groundingMetadata,
                        };
                      }
                      return m;
                    }),
                  };
                }
                return c;
              })
            );
          } catch (e) {
            console.error('Failed to parse SSE chunk:', e);
          }
        }
      }

      // Check if code block in response can automatically be suggested in Canvas
      const codeMatch = accumulatedContent.match(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/);
      if (codeMatch && codeMatch[2]) {
        const lang = codeMatch[1]?.toLowerCase() || 'code';
        if (['html', 'svg', 'javascript', 'tsx', 'jsx', 'typescript', 'python', 'go', 'rust', 'java', 'sql', 'cpp'].includes(lang)) {
          setActiveArtifact({
            title: `${lang.toUpperCase()} Code`,
            code: codeMatch[2].trim(),
            language: lang,
          });
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Streaming error:', err);
        accumulatedContent += `\n\n*Request failed: ${err.message || 'Network error'}*`;
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;

      // Finalize message streaming status
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === convId) {
            return {
              ...c,
              messages: c.messages.map((m) => {
                if (m.id === messageId) {
                  return {
                    ...m,
                    content: accumulatedContent,
                    isStreaming: false,
                    groundingMetadata: accumulatedGrounding || m.groundingMetadata,
                  };
                }
                return m;
              }),
            };
          }
          return c;
        })
      );
    }
  };

  const handleCopyMessage = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleOpenArtifact = (code: string, language: string, title?: string) => {
    setActiveArtifact({
      title: title || `${language.toUpperCase()} Artifact`,
      code,
      language,
    });
    setIsCanvasOpen(true);
  };

  const handleRunStudioAction = (codeOrPrompt: string, mode: BlackboxDevMode, lang: string) => {
    setBlackboxMode(mode);
    setTargetLanguage(lang);
    handleSendMessage(codeOrPrompt, undefined, mode, lang);
  };

  const handleSelectTemplate = (template: PromptTemplate) => {
    handleSendMessage(template.prompt);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0d0d14] text-zinc-100 font-sans">
      {/* ChatGPT-style Left Sidebar */}
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        onTogglePinConversation={handleTogglePin}
        onOpenTemplates={() => setIsTemplatesModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onAutoSummarizeTitle={handleAutoSummarizeTitle}
        summarizingTitleId={summarizingTitleId}
        isOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      {/* Main Workspace (Chat Column + Optional Canvas Workspace) */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        {/* Top Header */}
        <ChatHeader
          conversation={currentConversation}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
          webSearch={webSearch}
          onToggleWebSearch={() => setWebSearch(!webSearch)}
          thinking={thinking}
          onToggleThinking={() => setThinking(!thinking)}
          isCanvasOpen={isCanvasOpen}
          onToggleCanvas={() => setIsCanvasOpen(!isCanvasOpen)}
          onClearMessages={handleClearMessages}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          hasActiveArtifact={!!activeArtifact}
          onAutoSummarizeTitle={handleAutoSummarizeTitle}
          isSummarizingTitle={summarizingTitleId === activeId}
          onRenameConversation={handleRenameConversation}
          onOpenStudio={() => setIsStudioModalOpen(true)}
        />

        {/* Content Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Chat Messages Column */}
          <div className="flex-1 flex flex-col h-full min-w-0 relative bg-[#0d0d14]">
            {/* Messages Scroll Area */}
            <div
              ref={chatScrollContainerRef}
              className="flex-1 overflow-y-auto px-4 py-6 space-y-6 md:px-8"
            >
              {!currentConversation || currentConversation.messages.length === 0 ? (
                <EmptyChatHero
                  onSelectPrompt={(p) => handleSendMessage(p)}
                  selectedModel={selectedModel}
                />
              ) : (
                <div className="max-w-4xl mx-auto space-y-6">
                  {currentConversation.messages.map((message, idx) => {
                    const isUser = message.role === 'user';
                    const isCopied = copiedMessageId === message.id;

                    return (
                      <div
                        key={message.id}
                        className={`flex gap-3.5 sm:gap-4 ${
                          isUser ? 'justify-end' : 'justify-start'
                        } group animate-in fade-in duration-200`}
                      >
                        {/* Avatar */}
                        {!isUser && (
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/20 mt-0.5">
                            <Bot className="w-4 h-4 text-white" />
                          </div>
                        )}

                        {/* Message Bubble & Content */}
                        <div
                          className={`max-w-[88%] sm:max-w-[80%] rounded-2xl ${
                            isUser
                              ? 'bg-[#212330] text-zinc-100 px-4 py-3 border border-zinc-700/60 shadow-md'
                              : 'w-full bg-[#13141e] border border-zinc-800/80 px-4 sm:px-6 py-4 rounded-2xl shadow-lg'
                          }`}
                        >
                          {/* Attachments if user message */}
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-3">
                              {message.attachments.map((att) => (
                                <div
                                  key={att.id}
                                  className="rounded-xl overflow-hidden border border-zinc-700 bg-black/40"
                                >
                                  {att.mimeType.startsWith('image/') ? (
                                    <img
                                      src={`data:${att.mimeType};base64,${att.data}`}
                                      alt={att.name}
                                      className="max-h-56 max-w-xs object-cover rounded-xl"
                                    />
                                  ) : (
                                    <div className="p-2 text-xs font-mono text-zinc-300">
                                      📄 {att.name}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Message Body */}
                          {isUser ? (
                            <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-100">
                              {message.content}
                            </div>
                          ) : (
                            <div>
                              {/* Deep Reasoning Box if thinking was used */}
                              {thinking && message.isStreaming && !message.content && (
                                <div className="mb-3 p-3 rounded-xl bg-purple-950/20 border border-purple-500/30 flex items-center gap-2 text-xs text-purple-300 animate-pulse">
                                  <Brain className="w-4 h-4 text-purple-400 animate-spin" />
                                  <span>Reasoning and formulating response step by step...</span>
                                </div>
                              )}

                              {/* Web Grounding Sources (if search was enabled) */}
                              {message.groundingMetadata && (
                                <GroundingSources metadata={message.groundingMetadata} />
                              )}

                              {/* Formatted Markdown Content */}
                              <MarkdownRenderer
                                content={message.content}
                                isStreaming={message.isStreaming}
                                onOpenArtifact={handleOpenArtifact}
                              />

                              {/* Assistant Action Toolbar */}
                              {!message.isStreaming && message.content && (
                                <div className="mt-4 pt-3 border-t border-zinc-800/60 flex items-center justify-between text-xs text-zinc-400">
                                  <div className="flex items-center gap-1 sm:gap-2">
                                    <button
                                      onClick={() => handleCopyMessage(message.id, message.content)}
                                      className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                                      title="Copy response"
                                    >
                                      {isCopied ? (
                                        <>
                                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                                          <span className="text-emerald-400">Copied</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3.5 h-3.5" />
                                          <span>Copy</span>
                                        </>
                                      )}
                                    </button>

                                    {/* Audio TTS Read-aloud button */}
                                    <AudioVoicePlayer
                                      text={message.content}
                                      defaultVoice={settings.ttsVoice}
                                    />

                                    {/* Regenerate button */}
                                    <button
                                      onClick={() => handleRegenerate(idx)}
                                      className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                                      title="Regenerate this response"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Regenerate</span>
                                    </button>
                                  </div>

                                  <div className="text-[11px] text-zinc-500 font-mono flex items-center gap-1.5">
                                    <span>{message.modelUsed || selectedModel}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* User Avatar */}
                        {isUser && (
                          <div className="w-8 h-8 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                            <User className="w-4 h-4 text-zinc-300" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Bottom Floating Composer Input */}
            <ChatInput
              onSendMessage={handleSendMessage}
              isStreaming={isStreaming}
              onStopStreaming={handleStopStreaming}
              webSearch={webSearch}
              onToggleWebSearch={() => setWebSearch(!webSearch)}
              thinking={thinking}
              onToggleThinking={() => setThinking(!thinking)}
              blackboxMode={blackboxMode}
              onSelectBlackboxMode={setBlackboxMode}
              targetLanguage={targetLanguage}
              onSelectLanguage={setTargetLanguage}
              onOpenStudio={() => setIsStudioModalOpen(true)}
            />
          </div>

          {/* Interactive Side-by-Side Artifacts / Canvas Workspace */}
          {isCanvasOpen && (
            <div className="w-full md:w-[48%] h-full shrink-0 border-l border-zinc-800">
              <CodeArtifactViewer
                artifact={activeArtifact}
                onClose={() => setIsCanvasOpen(false)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Blackbox Developer Studio Modal */}
      <BlackboxStudioModal
        isOpen={isStudioModalOpen}
        onClose={() => setIsStudioModalOpen(false)}
        onRunAction={handleRunStudioAction}
      />

      {/* Prompt Templates Modal */}
      <PromptTemplatesModal
        isOpen={isTemplatesModalOpen}
        onClose={() => setIsTemplatesModalOpen(false)}
        onSelectTemplate={handleSelectTemplate}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        onSaveSettings={(newSettings) => {
          setSettings(newSettings);
          setSelectedModel(newSettings.defaultModel);
        }}
      />
    </div>
  );
}
