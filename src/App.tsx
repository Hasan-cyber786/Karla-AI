import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  getStoredConversations,
  saveConversations,
  getStoredActiveId,
  saveActiveId,
  getStoredSettings,
  saveSettings,
  createStarterConversation,
} from './lib/storage';
import {
  BUILTIN_PLUGINS,
  getStoredPluginState,
  savePluginState,
  getStoredCustomPlugins,
  saveCustomPlugins,
  getStoredPluginActivity,
  savePluginActivity,
} from './lib/plugins';
import { getModelById } from './lib/models';
import { Conversation, Message, Attachment, AppSettings, PromptTemplate, BlackboxDevMode } from './types/chat';
import type {
  PluginActivityEntry,
  PluginDefinition,
  PluginPermissionMode,
  PluginStateMap,
  PluginToolCallTrace,
} from './types/plugins';
import { Sidebar } from './components/Sidebar';
import { ChatHeader } from './components/ChatHeader';
import { ChatInput } from './components/ChatInput';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { GroundingSources } from './components/GroundingSources';
import { AudioVoicePlayer } from './components/AudioVoicePlayer';
import { EmptyChatHero } from './components/EmptyChatHero';
import { PromptTemplatesModal } from './components/PromptTemplatesModal';
import { SettingsModal } from './components/SettingsModal';
import { BlackboxStudioModal } from './components/BlackboxStudioModal';
import { PluginsModal } from './components/PluginsModal';
import { PluginCallTrace } from './components/PluginCallTrace';
import { AuthGateModal } from './components/AuthGateModal';
import { UpgradePlanModal } from './components/UpgradePlanModal';
import { useAuthPlan } from './contexts/AuthPlanContext';
import {
  deleteConversationFromFirestore,
  loadConversationsFromFirestore,
  upsertChatMessageInFirestore,
  upsertConversationMetadata,
} from './lib/firestoreSync';
import {
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Clock,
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
  const [pluginState, setPluginState] = useState<PluginStateMap>(() => getStoredPluginState());
  const [customPlugins, setCustomPlugins] = useState<PluginDefinition[]>(() => getStoredCustomPlugins());
  const [pluginActivity, setPluginActivity] = useState<PluginActivityEntry[]>(() => getStoredPluginActivity());
  const [webSearch, setWebSearch] = useState<boolean>(
    () => getStoredPluginState()['web-search']?.enabled ?? settings.enableWebSearch
  );
  const [thinking, setThinking] = useState<boolean>(settings.enableThinking);

  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isPluginsModalOpen, setIsPluginsModalOpen] = useState<boolean>(false);

  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [summarizingTitleId, setSummarizingTitleId] = useState<string | null>(null);

  // Blackbox AI Developer Mode state
  const [blackboxMode, setBlackboxMode] = useState<BlackboxDevMode>('general');
  const [targetLanguage, setTargetLanguage] = useState<string>('Auto');
  const [isStudioModalOpen, setIsStudioModalOpen] = useState<boolean>(false);

  const allPlugins = useMemo(
    () => [...BUILTIN_PLUGINS, ...customPlugins],
    [customPlugins]
  );

  const enabledPluginCount = useMemo(
    () => allPlugins.filter((p) => pluginState[p.id]?.enabled).length,
    [allPlugins, pluginState]
  );

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const {
    user,
    authReady,
    canSendMessage,
    recordMessageSent,
    openAuthModal,
    openUpgradeModal,
    canUseModel,
  } = useAuthPlan();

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

  // Persist plugin state, custom plugins, and activity log
  useEffect(() => {
    savePluginState(pluginState);
  }, [pluginState]);

  useEffect(() => {
    saveCustomPlugins(customPlugins);
  }, [customPlugins]);

  useEffect(() => {
    savePluginActivity(pluginActivity);
  }, [pluginActivity]);

  const appendPluginActivity = (trace: PluginToolCallTrace) => {
    if (
      trace.status !== 'completed' &&
      trace.status !== 'error' &&
      trace.status !== 'denied'
    ) {
      return;
    }
    const entry: PluginActivityEntry = {
      id: trace.id,
      pluginId: trace.pluginId,
      pluginName: trace.pluginName,
      toolName: trace.toolName,
      argsPreview: JSON.stringify(trace.args || {}).slice(0, 120),
      status: trace.status,
      resultSummary: trace.resultSummary || trace.error || trace.toolName,
      durationMs: trace.durationMs,
      sourceUrl: trace.sourceUrl,
      timestamp: trace.timestamp || Date.now(),
    };
    setPluginActivity((prev) => {
      const filtered = prev.filter((item) => item.id !== entry.id);
      return [entry, ...filtered].slice(0, 60);
    });
  };

  const handleTogglePlugin = (pluginId: string, enabled: boolean) => {
    setPluginState((prev) => ({
      ...prev,
      [pluginId]: {
        enabled,
        permissionMode: prev[pluginId]?.permissionMode || 'auto',
      },
    }));
    if (pluginId === 'web-search') {
      setWebSearch(enabled);
    }
  };

  const handleToggleWebSearch = () => {
    const next = !webSearch;
    setWebSearch(next);
    setPluginState((prev) => ({
      ...prev,
      'web-search': {
        enabled: next,
        permissionMode: prev['web-search']?.permissionMode || 'auto',
      },
    }));
  };

  const handleChangePluginPermission = (pluginId: string, mode: PluginPermissionMode) => {
    setPluginState((prev) => ({
      ...prev,
      [pluginId]: {
        enabled: prev[pluginId]?.enabled ?? true,
        permissionMode: mode,
      },
    }));
  };

  const handleSaveCustomPlugin = (plugin: PluginDefinition) => {
    setCustomPlugins((prev) => {
      const exists = prev.some((p) => p.id === plugin.id);
      return exists ? prev.map((p) => (p.id === plugin.id ? plugin : p)) : [plugin, ...prev];
    });
    setPluginState((prev) => ({
      ...prev,
      [plugin.id]: {
        enabled: prev[plugin.id]?.enabled ?? true,
        permissionMode: prev[plugin.id]?.permissionMode || 'auto',
      },
    }));
  };

  const handleDeleteCustomPlugin = (pluginId: string) => {
    setCustomPlugins((prev) => prev.filter((p) => p.id !== pluginId));
    setPluginState((prev) => {
      const next = { ...prev };
      delete next[pluginId];
      return next;
    });
  };

  const handleClearPluginActivity = () => {
    setPluginActivity([]);
  };

  const handleTryPluginPrompt = (pluginId: string, prompt: string) => {
    handleTogglePlugin(pluginId, true);
    setIsPluginsModalOpen(false);
    handleSendMessage(prompt, undefined, undefined, undefined, [pluginId]);
  };

  // Fall back to default free model if user signs out or downgrades from Pro
  useEffect(() => {
    const modelInfo = getModelById(selectedModel);
    if (modelInfo.requiresPro && !canUseModel(modelInfo.requiresPro)) {
      setSelectedModel('gemini-4-hydrogen');
    }
  }, [selectedModel, canUseModel]);

  // Load & sync Firestore conversations when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const syncFromFirestore = async () => {
      try {
        const remote = await loadConversationsFromFirestore(user.uid);
        if (cancelled) return;

        if (remote.length > 0) {
          setConversations(remote);
          setActiveId((prev) =>
            prev && remote.some((c) => c.id === prev) ? prev : remote[0].id
          );
        } else {
          // Upload any non-empty local guest conversations into the newly signed-in account
          const localWithMessages = conversations.filter((c) => c.messages.length > 0);
          for (const conv of localWithMessages) {
            await upsertConversationMetadata(user.uid, conv);
            for (const msg of conv.messages) {
              await upsertChatMessageInFirestore(user.uid, conv.id, msg);
            }
          }
        }
      } catch (err) {
        console.error('Failed to sync conversations from Firestore:', err);
      }
    };

    syncFromFirestore();
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);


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
    if (user) {
      deleteConversationFromFirestore(user.uid, id).catch((err) =>
        console.error('Failed to delete conversation from Firestore:', err)
      );
    }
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
      prev.map((c) => {
        if (c.id === id) {
          const updated = { ...c, title: newTitle, updatedAt: Date.now() };
          if (user && updated.messages.length > 0) {
            upsertConversationMetadata(user.uid, updated).catch((err) =>
              console.error('Failed to update conversation title in Firestore:', err)
            );
          }
          return updated;
        }
        return c;
      })
    );
  };

  // Pin toggle
  const handleTogglePin = (id: string) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const updated = { ...c, isPinned: !c.isPinned };
          if (user && updated.messages.length > 0) {
            upsertConversationMetadata(user.uid, updated).catch((err) =>
              console.error('Failed to update pin status in Firestore:', err)
            );
          }
          return updated;
        }
        return c;
      })
    );
  };

  // Clear messages in current conversation
  const handleClearMessages = () => {
    if (!activeId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeId ? { ...c, messages: [], updatedAt: Date.now() } : c))
    );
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
    overrideLang?: string,
    mentionedPluginIds?: string[]
  ) => {
    const gate = canSendMessage();
    if (!gate.allowed) {
      if (gate.gate === 'auth') {
        openAuthModal('guest_limit');
      } else {
        openUpgradeModal('daily_limit');
      }
      return;
    }

    let targetChatId = activeId;
    let targetConv = currentConversation;

    if (!targetChatId) {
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
      targetChatId = newChat.id;
      targetConv = newChat;
    }

    const effectiveMode = overrideMode || blackboxMode;
    const effectiveLang = overrideLang || targetLanguage;

    const userMessage: Message = {
      id: 'msg-user-' + Date.now(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
      attachments,
      mentionedPlugins: mentionedPluginIds && mentionedPluginIds.length > 0 ? mentionedPluginIds : undefined,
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

    const isFirstUserMessage = !targetConv || targetConv.messages.length === 0;

    // Record usage quota
    recordMessageSent().catch((err) => console.error('Failed to record usage:', err));

    // Update conversation with user message and streaming placeholder
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === targetChatId) {
          return {
            ...c,
            updatedAt: Date.now(),
            messages: [...c.messages, userMessage, initialAssistantMessage],
          };
        }
        return c;
      })
    );

    // Sync conversation metadata & user message to Firestore if signed in
    if (user) {
      const convMeta: Conversation = {
        id: targetChatId,
        title: targetConv?.title || 'New Conversation',
        createdAt: targetConv?.createdAt || Date.now(),
        updatedAt: Date.now(),
        model: selectedModel,
        isPinned: targetConv?.isPinned || false,
        messages: [],
      };
      upsertConversationMetadata(user.uid, convMeta)
        .then(() => upsertChatMessageInFirestore(user.uid, targetChatId!, userMessage))
        .catch((err) => console.error('Failed to sync message to Firestore:', err));
    }

    // Auto-generate title if this is the first message
    if (isFirstUserMessage) {
      generateTitleForChat(targetChatId, text);
    } else {
      // Check if user is requesting a rename of the chat
      const isRenameRequest = /(?:rename|give|change|update).*(?:chat|conversation|title)|(?:summarize.*title)|(?:suggest.*title)/i.test(text);
      if (isRenameRequest && targetConv && targetConv.messages.length > 0) {
        handleAutoSummarizeTitle(targetChatId);
      }
    }

    // Call streaming API
    await streamResponse(
      targetChatId,
      assistantMessageId,
      [...(targetConv?.messages || []), userMessage],
      effectiveMode,
      effectiveLang,
      mentionedPluginIds
    );
  };

  // Regenerate last response
  const handleRegenerate = async (messageIndex: number) => {
    if (!currentConversation || isStreaming || !activeId) return;
    const gate = canSendMessage();
    if (!gate.allowed) {
      if (gate.gate === 'auth') {
        openAuthModal('guest_limit');
      } else {
        openUpgradeModal('daily_limit');
      }
      return;
    }

    recordMessageSent().catch((err) => console.error('Failed to record usage:', err));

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
            prev.map((c) => {
              if (c.id === convId) {
                const updated = { ...c, title: data.title };
                if (user) {
                  upsertConversationMetadata(user.uid, updated).catch((err) =>
                    console.error('Failed to sync generated title:', err)
                  );
                }
                return updated;
              }
              return c;
            })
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
    lang?: string,
    mentionedPluginIds?: string[],
    approvedTools?: string[],
    deniedTools?: string[],
    permissionOverride?: PluginStateMap
  ) => {
    setIsStreaming(true);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const effectiveMode = mode || blackboxMode;
    const effectiveLang = lang || targetLanguage;
    const effectivePluginState = permissionOverride || pluginState;

    const lastUserMessage = [...messageHistory].reverse().find((m) => m.role === 'user');
    const forcedPlugins = Array.from(
      new Set([
        ...(mentionedPluginIds || []),
        ...(lastUserMessage?.mentionedPlugins || []),
      ])
    );

    const enabledPluginIds = Array.from(
      new Set([
        ...allPlugins
          .filter((p) => effectivePluginState[p.id]?.enabled)
          .map((p) => p.id),
        ...forcedPlugins,
      ])
    );

    const pluginPermissions: Record<string, PluginPermissionMode> = {};
    for (const plugin of allPlugins) {
      pluginPermissions[plugin.id] = effectivePluginState[plugin.id]?.permissionMode || 'auto';
    }

    const activeCustomPlugins = customPlugins.filter(
      (p) => effectivePluginState[p.id]?.enabled || forcedPlugins.includes(p.id)
    );

    let accumulatedContent = '';
    let accumulatedGrounding: any = null;
    let accumulatedPluginCalls: PluginToolCallTrace[] = [];
    let awaitingApproval = false;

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
          webSearch: webSearch || forcedPlugins.includes('web-search'),
          thinking: thinking,
          temperature: settings.temperature,
          blackboxMode: effectiveMode,
          targetLanguage: effectiveLang,
          enabledPlugins: enabledPluginIds,
          customPlugins: activeCustomPlugins,
          forcedPlugins,
          pluginPermissions,
          approvedTools,
          deniedTools,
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

      const processSseEvent = (rawEvent: string) => {
        const lines = rawEvent.split(/\r?\n/);
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const jsonStr = trimmed.substring(6);
          if (jsonStr === '[DONE]') return;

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
              if (data.pluginCall) {
                const trace: PluginToolCallTrace = data.pluginCall;
                const existingIdx = accumulatedPluginCalls.findIndex((t) => t.id === trace.id);
                if (existingIdx >= 0) {
                  accumulatedPluginCalls = accumulatedPluginCalls.map((t, i) =>
                    i === existingIdx ? trace : t
                  );
                } else {
                  accumulatedPluginCalls = [...accumulatedPluginCalls, trace];
                }
                if (trace.status === 'awaiting_approval') {
                  awaitingApproval = true;
                }
                if (
                  trace.status === 'completed' ||
                  trace.status === 'error' ||
                  trace.status === 'denied'
                ) {
                  appendPluginActivity(trace);
                }
              }
              if (data.approvalRequest) {
                awaitingApproval = true;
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
                          pluginCalls: accumulatedPluginCalls.length > 0 ? [...accumulatedPluginCalls] : m.pluginCalls,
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
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() || '';

        for (const evt of events) {
          if (evt.trim()) processSseEvent(evt);
        }
      }

      if (buffer.trim()) {
        processSseEvent(buffer);
      }

      if (!accumulatedContent.trim() && !awaitingApproval) {
        accumulatedContent = '*No response was returned. Please try sending your message again.*';
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        if (!accumulatedContent.trim() && !awaitingApproval) {
          accumulatedContent = '*Response stopped.*';
        }
      } else {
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
                    pluginCalls: accumulatedPluginCalls.length > 0 ? [...accumulatedPluginCalls] : m.pluginCalls,
                  };
                }
                return m;
              }),
            };
          }
          return c;
        })
      );

      // Persist finalized assistant message to Firestore when signed in
      if (user && accumulatedContent) {
        upsertChatMessageInFirestore(user.uid, convId, {
          id: messageId,
          role: 'assistant',
          content: accumulatedContent,
          timestamp: Date.now(),
          modelUsed: selectedModel,
        }).catch((err) => console.error('Failed to save assistant response to Firestore:', err));
      }
    }
  };

  const handleCopyMessage = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleRunStudioAction = (codeOrPrompt: string, mode: BlackboxDevMode, lang: string) => {
    setBlackboxMode(mode);
    setTargetLanguage(lang);
    handleSendMessage(codeOrPrompt, undefined, mode, lang);
  };

  const handleSelectTemplate = (template: PromptTemplate) => {
    handleSendMessage(template.prompt);
  };

  const handleResolvePluginApproval = async (
    messageIndex: number,
    messageId: string,
    pluginId: string,
    toolName: string,
    decision: 'allow_once' | 'always_allow' | 'deny'
  ) => {
    if (!currentConversation || !activeId || isStreaming) return;
    const historyBeforeAssistant = currentConversation.messages.slice(0, messageIndex);

    let nextPluginState: PluginStateMap | undefined;
    if (decision === 'always_allow') {
      nextPluginState = {
        ...pluginState,
        [pluginId]: {
          enabled: true,
          permissionMode: 'auto',
        },
      };
      setPluginState(nextPluginState);
    }

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeId) return c;
        return {
          ...c,
          messages: c.messages.map((m) =>
            m.id === messageId
              ? { ...m, content: '', isStreaming: true, pluginCalls: [] }
              : m
          ),
        };
      })
    );

    const lastUserMsg = [...historyBeforeAssistant].reverse().find((m) => m.role === 'user');
    await streamResponse(
      activeId,
      messageId,
      historyBeforeAssistant,
      blackboxMode,
      targetLanguage,
      lastUserMsg?.mentionedPlugins,
      decision === 'deny' ? undefined : [toolName],
      decision === 'deny' ? [toolName] : undefined,
      nextPluginState
    );
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_rgba(255,255,255,1),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(228,228,231,0.55),_transparent_55%),linear-gradient(135deg,_#ffffff_0%,_#fafafa_48%,_#f4f4f5_100%)] dark:bg-[radial-gradient(ellipse_at_top_left,_rgba(39,39,42,0.45),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(24,24,27,0.8),_transparent_55%),linear-gradient(135deg,_#09090b_0%,_#0e0e11_48%,_#141418_100%)] text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-200">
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
        onOpenPlugins={() => setIsPluginsModalOpen(true)}
        enabledPluginCount={enabledPluginCount}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onAutoSummarizeTitle={handleAutoSummarizeTitle}
        summarizingTitleId={summarizingTitleId}
        isOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        {/* Top Header */}
        <ChatHeader
          isSidebarOpen={isSidebarOpen}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onOpenStudio={() => setIsStudioModalOpen(true)}
          onOpenPlugins={() => setIsPluginsModalOpen(true)}
          enabledPluginCount={enabledPluginCount}
        />

        {/* Content Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Chat Messages Column */}
          <div className="flex-1 flex flex-col h-full min-w-0 relative bg-transparent">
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
                        className={`flex ${
                          isUser ? 'justify-end' : 'justify-start'
                        } group animate-in fade-in duration-200`}
                      >
                        {/* Message Bubble & Content */}
                        <div
                          className={`max-w-[88%] sm:max-w-[80%] rounded-2xl ${
                            isUser
                              ? 'bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 dark:from-zinc-100 dark:via-white dark:to-zinc-200 text-white dark:text-zinc-950 px-4 py-3 border border-zinc-800 dark:border-zinc-200 shadow-md shadow-zinc-900/10 dark:shadow-black/30'
                              : `${!message.content && message.isStreaming && (!message.pluginCalls || message.pluginCalls.length === 0) ? 'w-fit px-4 py-2.5' : 'w-full px-4 sm:px-6 py-4'} bg-white/85 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/90 dark:border-zinc-800/90 text-zinc-900 dark:text-zinc-100 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.28)]`
                          }`}
                        >
                          {/* Attachments if user message */}
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-3">
                              {message.attachments.map((att) => (
                                <div
                                  key={att.id}
                                  className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800"
                                >
                                  {att.mimeType.startsWith('image/') ? (
                                    <img
                                      src={`data:${att.mimeType};base64,${att.data}`}
                                      alt={att.name}
                                      className="max-h-56 max-w-xs object-cover rounded-xl"
                                    />
                                  ) : (
                                    <div className="p-2 text-xs font-mono text-zinc-700 dark:text-zinc-200">
                                      📄 {att.name}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Message Body */}
                          {isUser ? (
                            <div className="whitespace-pre-wrap text-sm leading-relaxed text-white dark:text-zinc-950">
                              {message.content}
                            </div>
                          ) : (
                            <div>
                              {/* Plugin Tool Call Traces & Approval Cards */}
                              {message.pluginCalls && message.pluginCalls.length > 0 && (
                                <PluginCallTrace
                                  calls={message.pluginCalls}
                                  onApproveOnce={(pluginId, toolName) =>
                                    handleResolvePluginApproval(idx, message.id, pluginId, toolName, 'allow_once')
                                  }
                                  onAlwaysAllow={(pluginId, toolName) =>
                                    handleResolvePluginApproval(idx, message.id, pluginId, toolName, 'always_allow')
                                  }
                                  onDeny={(pluginId, toolName) =>
                                    handleResolvePluginApproval(idx, message.id, pluginId, toolName, 'deny')
                                  }
                                />
                              )}

                              {/* Thinking dots indicator while waiting for first token */}
                              {message.isStreaming && !message.content ? (
                                <div
                                  className="inline-flex items-center gap-1.5 py-1.5 px-0.5"
                                  role="status"
                                  aria-label="Thinking"
                                >
                                  <span className="thinking-dot" />
                                  <span className="thinking-dot" />
                                  <span className="thinking-dot" />
                                </div>
                              ) : message.content ? (
                                <>
                                  {/* Web Grounding Sources (if search was enabled) */}
                                  {message.groundingMetadata && (
                                    <GroundingSources metadata={message.groundingMetadata} />
                                  )}

                                  {/* Formatted Markdown Content */}
                                  <MarkdownRenderer
                                    content={message.content}
                                    isStreaming={message.isStreaming}
                                  />
                                </>
                              ) : null}

                              {/* Assistant Action Toolbar */}
                              {!message.isStreaming && message.content && (
                                <div className="mt-4 pt-3 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                                  <div className="flex items-center gap-1 sm:gap-2">
                                    <button
                                      onClick={() => handleCopyMessage(message.id, message.content)}
                                      className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                                      title="Copy response"
                                    >
                                      {isCopied ? (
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

                                    {/* Audio TTS Read-aloud button */}
                                    <AudioVoicePlayer
                                      text={message.content}
                                      defaultVoice={settings.ttsVoice}
                                    />

                                    {/* Regenerate button */}
                                    <button
                                      onClick={() => handleRegenerate(idx)}
                                      className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                                      title="Regenerate this response"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Regenerate</span>
                                    </button>
                                  </div>

                                  <div className="text-[11px] text-zinc-400 dark:text-zinc-500 font-mono flex items-center gap-1.5">
                                    <span>{getModelById(message.modelUsed || selectedModel).name}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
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
              onToggleWebSearch={handleToggleWebSearch}
              thinking={thinking}
              onToggleThinking={() => setThinking(!thinking)}
              blackboxMode={blackboxMode}
              onSelectBlackboxMode={setBlackboxMode}
              targetLanguage={targetLanguage}
              onSelectLanguage={setTargetLanguage}
              onOpenStudio={() => setIsStudioModalOpen(true)}
              plugins={allPlugins}
              pluginState={pluginState}
              onTogglePlugin={handleTogglePlugin}
              onOpenPlugins={() => setIsPluginsModalOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* Blackbox Developer Studio Modal */}
      <BlackboxStudioModal
        isOpen={isStudioModalOpen}
        onClose={() => setIsStudioModalOpen(false)}
        onRunAction={handleRunStudioAction}
      />

      {/* Plugins & Connectors Modal */}
      <PluginsModal
        isOpen={isPluginsModalOpen}
        onClose={() => setIsPluginsModalOpen(false)}
        pluginState={pluginState}
        customPlugins={customPlugins}
        activityLog={pluginActivity}
        onTogglePlugin={handleTogglePlugin}
        onChangePermission={handleChangePluginPermission}
        onTryPrompt={handleTryPluginPrompt}
        onSaveCustomPlugin={handleSaveCustomPlugin}
        onDeleteCustomPlugin={handleDeleteCustomPlugin}
        onClearActivity={handleClearPluginActivity}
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

      {/* Sign-In & Paid Upgrade Modals */}
      <AuthGateModal />
      <UpgradePlanModal />
    </div>
  );
}
