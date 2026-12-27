import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Square,
  Plus,
  Camera,
  Mic,
  MicOff,
  X,
  FileText,
  Image as ImageIcon,
  Loader2,
  Globe,
  Brain,
  Check,
  Lock,
  Crown,
  Plug,
  ChevronRight,
} from 'lucide-react';
import { Attachment, BlackboxDevMode } from '../types/chat';
import type { PluginDefinition, PluginStateMap } from '../types/plugins';
import { PluginIcon } from './PluginIcon';
import { BLACKBOX_MODES } from './BlackboxDevToolbar';
import { useAuthPlan } from '../contexts/AuthPlanContext';

interface ChatInputProps {
  onSendMessage: (
    text: string,
    attachments?: Attachment[],
    mode?: BlackboxDevMode,
    lang?: string,
    mentionedPluginIds?: string[]
  ) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  webSearch: boolean;
  onToggleWebSearch: () => void;
  thinking: boolean;
  onToggleThinking: () => void;
  blackboxMode: BlackboxDevMode;
  onSelectBlackboxMode: (mode: BlackboxDevMode) => void;
  targetLanguage: string;
  onSelectLanguage: (lang: string) => void;
  onOpenStudio?: () => void;
  plugins?: PluginDefinition[];
  pluginState?: PluginStateMap;
  onTogglePlugin?: (pluginId: string, enabled: boolean) => void;
  onOpenPlugins?: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  webSearch,
  onToggleWebSearch,
  thinking,
  onToggleThinking,
  blackboxMode,
  onSelectBlackboxMode,
  targetLanguage,
  plugins = [],
  pluginState = {},
  onTogglePlugin,
  onOpenPlugins,
}) => {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mentionedPluginIds, setMentionedPluginIds] = useState<string[]>([]);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);

  const mentionSuggestions =
    mentionQuery === null
      ? []
      : plugins.filter(
          (p) =>
            p.shortHandle.toLowerCase().includes(mentionQuery.toLowerCase()) ||
            p.name.toLowerCase().includes(mentionQuery.toLowerCase())
        ).slice(0, 6);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { activePlan, remainingMessages, canSendMessage, openAuthModal, openUpgradeModal } =
    useAuthPlan();

  const activeModeItem = BLACKBOX_MODES.find((m) => m.id === blackboxMode) || BLACKBOX_MODES[0];

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [text]);

  // Close + menu on outside click or Escape
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setIsPlusMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPlusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const selectMentionPlugin = (plugin: PluginDefinition) => {
    setMentionedPluginIds((prev) => (prev.includes(plugin.id) ? prev : [...prev, plugin.id]));
    setText((prev) => prev.replace(/(?:^|\s)@([a-zA-Z0-9_-]*)$/, (match) => {
      const leading = match.startsWith(' ') ? ' ' : '';
      return leading;
    }));
    setMentionQuery(null);
    setMentionIndex(0);
    if (onTogglePlugin && !pluginState[plugin.id]?.enabled) {
      onTogglePlugin(plugin.id, true);
    }
    textareaRef.current?.focus();
  };

  const handleTextChange = (val: string) => {
    setText(val);
    const match = val.match(/(?:^|\s)@([a-zA-Z0-9_-]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && mentionSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex((prev) => (prev + 1) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex((prev) => (prev - 1 + mentionSuggestions.length) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        selectMentionPlugin(mentionSuggestions[mentionIndex]);
        return;
      }
      if (e.key === 'Escape') {
        setMentionQuery(null);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    if (isStreaming) {
      onStopStreaming();
      return;
    }

    if (!text.trim() && attachments.length === 0) return;

    const gate = canSendMessage();
    if (!gate.allowed) {
      if (gate.gate === 'auth') {
        openAuthModal('guest_limit');
      } else {
        openUpgradeModal('daily_limit');
      }
      return;
    }

    onSendMessage(text.trim(), attachments, blackboxMode, targetLanguage, mentionedPluginIds);
    setText('');
    setAttachments([]);
    setMentionedPluginIds([]);
    setMentionQuery(null);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  // Handle file uploads (Images, PDFs, Audio, Docs, Code)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (file.size > 20 * 1024 * 1024) {
        return;
      }

      const reader = new FileReader();
      const lowerName = file.name.toLowerCase();
      const isBinaryMultimodal =
        file.type.startsWith('image/') ||
        file.type === 'application/pdf' ||
        lowerName.endsWith('.pdf') ||
        file.type.startsWith('audio/') ||
        file.type.startsWith('video/');

      if (isBinaryMultimodal) {
        reader.onload = () => {
          const result = reader.result as string;
          const base64Data = result.includes(',') ? result.split(',')[1] : result;
          const resolvedMime =
            file.type ||
            (lowerName.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');

          setAttachments((prev) => [
            ...prev,
            {
              id: 'att-' + Math.random().toString(36).substring(2, 9),
              name: file.name,
              mimeType: resolvedMime,
              data: base64Data,
              size: file.size,
            },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        reader.onload = () => {
          const content = (reader.result as string) || '';
          const bytes = new TextEncoder().encode(content);
          let binary = '';
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64Data = btoa(binary);
          setAttachments((prev) => [
            ...prev,
            {
              id: 'att-' + Math.random().toString(36).substring(2, 9),
              name: file.name,
              mimeType: 'text/plain',
              data: base64Data,
              size: file.size,
            },
          ]);
        };
        reader.readAsText(file);
      }
    });

    e.target.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  // Camera capture flow
  const openCamera = async () => {
    setIsPlusMenuOpen(false);
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraFallbackInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      cameraStreamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setCameraError('Unable to access camera directly. You can choose an image file instead.');
      setIsCameraOpen(true);
    }
  };

  const closeCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    setIsCameraOpen(false);
    setCameraError(null);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/png');
    const base64Data = dataUrl.split(',')[1];
    const approxBytes = Math.round((base64Data.length * 3) / 4);

    setAttachments((prev) => [
      ...prev,
      {
        id: 'att-' + Math.random().toString(36).substring(2, 9),
        name: `camera-${Date.now()}.png`,
        mimeType: 'image/png',
        data: base64Data,
        size: approxBytes,
      },
    ]);

    closeCamera();
  };

  // Microphone Speech to Text via Gemini 3.5 Transcribe
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        await processAudioTranscription(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);

      timerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Failed to access microphone:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const processAudioTranscription = async (blob: Blob) => {
    try {
      setIsTranscribing(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const res = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioData: base64Audio,
            mimeType: 'audio/webm',
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.transcription) {
            setText((prev) => (prev ? `${prev} ${data.transcription}` : data.transcription));
          }
        }
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      console.error('Error during audio transcription:', err);
    } finally {
      setIsTranscribing(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-4">

      {/* Attachments preview strip */}
      {attachments.length > 0 && (
        <div className="flex items-center gap-2 mb-2 overflow-x-auto pb-1">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="relative flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 shadow-xs shrink-0 group"
            >
              {att.mimeType.startsWith('image/') ? (
                <img
                  src={`data:${att.mimeType};base64,${att.data}`}
                  alt={att.name}
                  className="w-8 h-8 rounded-lg object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300">
                  <FileText className="w-4 h-4" />
                </div>
              )}
              <div className="max-w-[120px] truncate">
                <p className="font-medium truncate">{att.name}</p>
                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
                  {(att.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                onClick={() => removeAttachment(att.id)}
                className="p-1 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Aesthetic Composer Box with Dual-Theme Gradient Halo */}
      <div className="relative p-[1px] rounded-[26px] bg-gradient-to-r from-zinc-300/80 via-zinc-200/70 to-zinc-300/80 dark:from-zinc-700/80 dark:via-zinc-800/80 dark:to-zinc-700/80 shadow-[0_14px_40px_-12px_rgba(0,0,0,0.12)] dark:shadow-[0_14px_40px_-12px_rgba(0,0,0,0.55)] focus-within:from-zinc-400 focus-within:via-zinc-300 focus-within:to-zinc-400 dark:focus-within:from-zinc-500 dark:focus-within:via-zinc-600 dark:focus-within:to-zinc-500 focus-within:shadow-[0_18px_48px_-10px_rgba(0,0,0,0.16)] dark:focus-within:shadow-[0_18px_48px_-10px_rgba(0,0,0,0.65)] transition-all duration-300">
        <div className="relative rounded-[25px] bg-gradient-to-b from-white via-zinc-50/90 to-white/95 dark:from-zinc-900 dark:via-zinc-900/95 dark:to-zinc-950/95 backdrop-blur-2xl">
          {remainingMessages === 0 && activePlan === 'guest' && (
            <button
              type="button"
              onClick={() => openAuthModal('guest_limit')}
              className="w-full flex items-center justify-between px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 bg-gradient-to-r from-zinc-100 via-white to-zinc-100 dark:from-zinc-800/80 dark:via-zinc-900 dark:to-zinc-800/80 rounded-t-[25px] text-xs text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2 font-medium">
                <Lock className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
                Guest trial limit reached — sign in with Google for longer use
              </span>
              <span className="text-[11px] font-semibold text-white dark:text-zinc-950 bg-zinc-900 dark:bg-white px-2.5 py-0.5 rounded-full">
                Sign In
              </span>
            </button>
          )}

          {remainingMessages === 0 && activePlan === 'free' && (
            <button
              type="button"
              onClick={() => openUpgradeModal('daily_limit')}
              className="w-full flex items-center justify-between px-4 py-2 border-b border-amber-200 dark:border-amber-500/30 bg-gradient-to-r from-amber-50 via-white to-amber-50 dark:from-amber-950/40 dark:via-zinc-900 dark:to-amber-950/40 rounded-t-[25px] text-xs text-amber-900 dark:text-amber-200 hover:brightness-98 dark:hover:brightness-110 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2 font-medium">
                <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Daily Free limit reached — upgrade to Pro for unlimited messages
              </span>
              <span className="text-[11px] font-semibold text-white dark:text-zinc-950 bg-zinc-900 dark:bg-white px-2.5 py-0.5 rounded-full">
                Upgrade
              </span>
            </button>
          )}

          {/* Active Mode Pill Indicator */}
          {blackboxMode !== 'general' && (
            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/90 rounded-t-[25px] text-xs text-zinc-700 dark:text-zinc-300">
              <div className="flex items-center gap-2 font-mono">
                <span className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-white animate-pulse" />
                <span className="font-semibold text-zinc-900 dark:text-white">{activeModeItem.label} Mode</span>
                {targetLanguage && targetLanguage !== 'Auto' && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
                    {targetLanguage}
                  </span>
                )}
              </div>
              <button
                onClick={() => onSelectBlackboxMode('general')}
                className="text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                title="Reset to default chat"
              >
                <span>Reset</span>
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Recording Banner when mic is active */}
          {isRecording && (
            <div className="flex items-center justify-between px-4 py-2 border-b border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 rounded-t-[25px] text-xs text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span>Recording Voice ({formatTimer(recordingDuration)})...</span>
              </div>
              <button
                onClick={stopRecording}
                className="text-xs font-semibold text-rose-700 dark:text-rose-200 hover:text-rose-900 dark:hover:text-white px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-500/20 hover:bg-rose-200 dark:hover:bg-rose-500/30 transition-colors cursor-pointer"
              >
                Done & Transcribe
              </button>
            </div>
          )}

          {isTranscribing && (
            <div className="flex items-center gap-2 px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/80 rounded-t-[25px] text-xs text-zinc-700 dark:text-zinc-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Transcribing audio with Gemini...</span>
            </div>
          )}

          {/* @Mention Plugin Autocomplete Popup */}
          {mentionQuery !== null && mentionSuggestions.length > 0 && (
            <div className="absolute left-3 right-3 sm:right-auto sm:w-80 bottom-full mb-2 rounded-xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-1.5 z-50">
              <div className="px-2.5 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Mention a plugin
              </div>
              {mentionSuggestions.map((plugin, idx) => (
                <button
                  key={plugin.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectMentionPlugin(plugin);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                    idx === mentionIndex
                      ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PluginIcon name={plugin.iconName} className="w-3.5 h-3.5 shrink-0 text-zinc-600 dark:text-zinc-300" />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{plugin.name}</div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
                        @{plugin.shortHandle}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] text-zinc-400 shrink-0">
                    {pluginState[plugin.id]?.enabled ? 'On' : 'Enable'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Text Input Area */}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything or type @ for plugins"
            rows={1}
            className="w-full px-5 pt-4 pb-2.5 text-[14.5px] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 bg-transparent resize-none focus:outline-none max-h-48 leading-relaxed font-sans tracking-[0.005em]"
          />

        {/* Hidden Inputs for Camera fallback, Photos, and Files */}
        <input
          ref={cameraFallbackInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileUpload}
          className="hidden"
        />
        <input
          ref={photosInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.txt,.md,.js,.ts,.tsx,.jsx,.py,.json,.csv,.html,.css,.sql,.go,.rs,.java,.cpp,.c,.h,.yaml,.yml,.xml,.log,.sh,.rb,.php,image/*,audio/*"
          onChange={handleFileUpload}
          className="hidden"
        />

          {/* Bottom Actions Bar */}
          <div className="flex items-center justify-between px-3.5 pb-3 pt-1">
            {/* Left Action Buttons */}
            <div className="flex items-center gap-2">
              {/* (+) Plus Action Menu */}
              <div ref={plusMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsPlusMenuOpen((prev) => !prev)}
                  className={`flex items-center justify-center w-9 h-9 rounded-full transition-all duration-200 cursor-pointer ${
                    isPlusMenuOpen
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 shadow-md shadow-zinc-900/20 dark:shadow-black/40'
                      : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700'
                  }`}
                  title="Add camera, photos, files, web search, or deep think"
                >
                  <Plus className={`w-4 h-4 transition-transform duration-200 ${isPlusMenuOpen ? 'rotate-45' : ''}`} />
                </button>

                {isPlusMenuOpen && (
                  <div className="absolute left-0 bottom-full mb-3 w-64 rounded-2xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-2xl border border-zinc-200 dark:border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.14)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.55)] p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 space-y-0.5">
                    <button
                      type="button"
                      onClick={openCamera}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                        <Camera className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-200 shrink-0" />
                      </span>
                      <span>Camera</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsPlusMenuOpen(false);
                        photosInputRef.current?.click();
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="p-1.5 rounded-lg bg-pink-50 dark:bg-pink-500/15 border border-pink-200 dark:border-pink-500/30">
                        <ImageIcon className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400 shrink-0" />
                      </span>
                      <span>Photos</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsPlusMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30">
                        <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      </span>
                      <span>Files</span>
                    </button>

                    <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />

                    <button
                      type="button"
                      onClick={() => {
                        onToggleWebSearch();
                        setIsPlusMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        webSearch
                          ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                          : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30">
                          <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        </span>
                        <span>Web Search</span>
                      </div>
                      {webSearch && <Check className="w-3.5 h-3.5 text-zinc-900 dark:text-white" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onToggleThinking();
                        setIsPlusMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        thinking
                          ? 'bg-purple-50 dark:bg-purple-500/15 text-purple-900 dark:text-purple-200'
                          : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-500/15 border border-purple-200 dark:border-purple-500/30">
                          <Brain className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                        </span>
                        <span>Deep Think</span>
                      </div>
                      {thinking && <Check className="w-3.5 h-3.5 text-purple-700 dark:text-purple-300" />}
                    </button>

                    {onOpenPlugins && (
                      <>
                        <div className="my-1 border-t border-zinc-200 dark:border-zinc-800" />
                        <button
                          type="button"
                          onClick={() => {
                            setIsPlusMenuOpen(false);
                            onOpenPlugins();
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <span className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                              <Plug className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-200 shrink-0" />
                            </span>
                            <span>Plugins & Connectors</span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums text-zinc-500">
                            <span>{plugins.filter((p) => pluginState[p.id]?.enabled).length}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Voice Dictation Button */}
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`flex items-center justify-center w-9 h-9 rounded-full transition-all cursor-pointer ${
                  isRecording
                    ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/40 shadow-xs'
                    : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700'
                }`}
                title={isRecording ? 'Stop recording' : 'Dictate with voice'}
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              {/* Active Mode Status Indicators */}
              {webSearch && (
                <button
                  type="button"
                  onClick={onToggleWebSearch}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-all cursor-pointer shadow-2xs"
                  title="Web Search enabled (click to disable)"
                >
                  <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline">Web Search</span>
                  <X className="w-3 h-3 opacity-75" />
                </button>
              )}

              {thinking && (
                <button
                  type="button"
                  onClick={onToggleThinking}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-purple-50 dark:bg-purple-500/15 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30 hover:bg-purple-100 dark:hover:bg-purple-500/25 transition-all cursor-pointer shadow-2xs"
                  title="Deep Think enabled (click to disable)"
                >
                  <Brain className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span className="hidden sm:inline">Deep Think</span>
                  <X className="w-3 h-3 opacity-75" />
                </button>
              )}

              {/* Explicitly @mentioned plugin chips */}
              {mentionedPluginIds.map((pid) => {
                const plugin = plugins.find((p) => p.id === pid);
                if (!plugin) return null;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setMentionedPluginIds((prev) => prev.filter((id) => id !== pid))}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 transition-opacity hover:opacity-90 cursor-pointer"
                    title={`Remove @${plugin.shortHandle}`}
                  >
                    <PluginIcon name={plugin.iconName} className="w-3 h-3" />
                    <span className="font-mono">@{plugin.shortHandle}</span>
                    <X className="w-3 h-3 opacity-80" />
                  </button>
                );
              })}
            </div>

            {/* Right Action: Send / Stop button */}
            <div className="flex items-center gap-2">
              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  className="flex items-center justify-center w-9 h-9 rounded-full bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 border border-zinc-900 dark:border-white transition-all shadow-md cursor-pointer"
                  title="Stop generation"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!text.trim() && attachments.length === 0}
                  className={`flex items-center justify-center w-9 h-9 rounded-full transition-all duration-200 ${
                    text.trim() || attachments.length > 0
                      ? 'bg-gradient-to-tr from-zinc-950 via-zinc-800 to-zinc-700 dark:from-white dark:via-zinc-100 dark:to-zinc-300 hover:brightness-110 hover:scale-105 active:scale-95 text-white dark:text-zinc-950 cursor-pointer shadow-md shadow-zinc-900/20 dark:shadow-black/40'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-zinc-200 dark:border-zinc-700 cursor-not-allowed'
                  }`}
                  title="Send message"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Camera Capture Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 dark:bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl bg-gradient-to-b from-white to-zinc-50 dark:from-zinc-900 dark:to-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                <Camera className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                <span>Camera Capture</span>
              </div>
              <button
                type="button"
                onClick={closeCamera}
                className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4">
              {cameraError ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      closeCamera();
                      cameraFallbackInputRef.current?.click();
                    }}
                    className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Upload Photo Instead
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative rounded-xl overflow-hidden bg-zinc-950 aspect-video border border-zinc-200 dark:border-zinc-800">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={closeCamera}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={capturePhoto}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-semibold shadow-md cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Capture Photo</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
