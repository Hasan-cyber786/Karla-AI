import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Square,
  Paperclip,
  Mic,
  MicOff,
  X,
  FileText,
  Image as ImageIcon,
  Loader2,
  Globe,
  Brain,
} from 'lucide-react';
import { Attachment } from '../types/chat';

interface ChatInputProps {
  onSendMessage: (text: string, attachments?: Attachment[]) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  webSearch: boolean;
  onToggleWebSearch: () => void;
  thinking: boolean;
  onToggleThinking: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  webSearch,
  onToggleWebSearch,
  thinking,
  onToggleThinking,
}) => {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [text]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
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

    onSendMessage(text.trim(), attachments);
    setText('');
    setAttachments([]);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  // Handle file uploads (Images, Docs, Code)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      // Validate file size limit (max 15MB)
      if (file.size > 15 * 1024 * 1024) {
        alert(`File ${file.name} is too large. Max allowed is 15MB.`);
        return;
      }

      const reader = new FileReader();

      if (file.type.startsWith('image/')) {
        reader.onload = () => {
          const base64Data = (reader.result as string).split(',')[1];
          setAttachments((prev) => [
            ...prev,
            {
              id: 'att-' + Math.random().toString(36).substring(2, 9),
              name: file.name,
              mimeType: file.type || 'image/png',
              data: base64Data,
              size: file.size,
            },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        // Read text/code files
        reader.onload = () => {
          const content = reader.result as string;
          // Encode to base64
          const base64Data = btoa(unescape(encodeURIComponent(content)));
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

    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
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
        // Stop audio tracks
        stream.getTracks().forEach((track) => track.stop());

        // Send to backend for Gemini audio transcription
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
      alert('Microphone access was denied or is not supported.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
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
              className="relative flex items-center gap-2 p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 shrink-0 group"
            >
              {att.mimeType.startsWith('image/') ? (
                <img
                  src={`data:${att.mimeType};base64,${att.data}`}
                  alt={att.name}
                  className="w-8 h-8 rounded-lg object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400">
                  <FileText className="w-4 h-4" />
                </div>
              )}
              <div className="max-w-[120px] truncate">
                <p className="font-medium truncate">{att.name}</p>
                <p className="text-[10px] text-zinc-500 font-mono">
                  {(att.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                onClick={() => removeAttachment(att.id)}
                className="p-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Composer Box */}
      <div className="relative rounded-2xl bg-[#14151f] border border-zinc-800/90 shadow-xl focus-within:border-indigo-500/80 focus-within:ring-1 focus-within:ring-indigo-500/50 transition-all">
        {/* Recording Banner when mic is active */}
        {isRecording && (
          <div className="flex items-center justify-between px-4 py-2 border-b border-rose-500/20 bg-rose-500/10 rounded-t-2xl text-xs text-rose-300">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>Recording Voice ({formatTimer(recordingDuration)})...</span>
            </div>
            <button
              onClick={stopRecording}
              className="text-xs font-semibold text-rose-400 hover:text-rose-200"
            >
              Done & Transcribe
            </button>
          </div>
        )}

        {isTranscribing && (
          <div className="flex items-center gap-2 px-4 py-2 border-b border-indigo-500/20 bg-indigo-500/10 rounded-t-2xl text-xs text-indigo-300">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Transcribing audio with Gemini...</span>
          </div>
        )}

        {/* Text Input Area */}
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything, formulate ideas, paste code or request analysis..."
          rows={1}
          className="w-full px-4 pt-3.5 pb-2 text-sm text-zinc-100 placeholder-zinc-500 bg-transparent resize-none focus:outline-none max-h-48 leading-relaxed"
        />

        {/* Bottom Actions Bar */}
        <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
          {/* Left Action Buttons */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Attachment Button */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileUpload}
              className="hidden"
              accept="image/*,.txt,.md,.js,.ts,.tsx,.jsx,.py,.json,.csv,.html,.css"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 transition-colors"
              title="Attach files or images"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            {/* Voice Dictation Button */}
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`p-2 rounded-xl transition-all ${
                isRecording
                  ? 'bg-rose-500/20 text-rose-400 hover:bg-rose-500/30'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80'
              }`}
              title={isRecording ? 'Stop recording' : 'Dictate with voice'}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <div className="w-px h-3.5 bg-zinc-800 mx-0.5" />

            {/* In-composer quick toggle: Web Search */}
            <button
              onClick={onToggleWebSearch}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-all ${
                webSearch
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/60'
              }`}
              title="Enable web search grounding"
            >
              <Globe className="w-3 h-3" />
              <span className="hidden sm:inline">Search</span>
            </button>

            {/* In-composer quick toggle: Deep Reasoning */}
            <button
              onClick={onToggleThinking}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-all ${
                thinking
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/60'
              }`}
              title="Enable deep thinking mode"
            >
              <Brain className="w-3 h-3" />
              <span className="hidden sm:inline">Think</span>
            </button>
          </div>

          {/* Right Action: Send / Stop button */}
          <div className="flex items-center gap-2">
            {isStreaming ? (
              <button
                onClick={onStopStreaming}
                className="flex items-center justify-center w-8 h-8 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 transition-colors shadow-sm"
                title="Stop generation"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={!text.trim() && attachments.length === 0}
                className={`flex items-center justify-center w-8 h-8 rounded-xl transition-all shadow-md ${
                  text.trim() || attachments.length > 0
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-indigo-600/30'
                    : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                }`}
                title="Send message"
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-2 text-center text-[11px] text-zinc-500">
        Chat AI can make mistakes. Verify important facts, code, and information.
      </div>
    </div>
  );
};
