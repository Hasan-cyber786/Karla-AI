import React, { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, Loader2, Square, Play } from 'lucide-react';

interface AudioVoicePlayerProps {
  text: string;
  defaultVoice?: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
}

export const AudioVoicePlayer: React.FC<AudioVoicePlayerProps> = ({ text, defaultVoice = 'Kore' }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handlePlayTTS = async () => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    if (audioUrl && audioRef.current) {
      audioRef.current.play();
      setIsPlaying(true);
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voice: defaultVoice,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to generate speech audio');
      }

      const data = await res.json();
      if (!data.audioUrl) {
        throw new Error('No audio returned');
      }

      setAudioUrl(data.audioUrl);
      const audio = new Audio(data.audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        setIsPlaying(false);
      };

      audio.onerror = () => {
        setIsPlaying(false);
        setIsLoading(false);
      };

      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      console.error('Error generating/playing TTS:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        onClick={handlePlayTTS}
        disabled={isLoading}
        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
          isPlaying
            ? 'bg-zinc-900 text-white border border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
            : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800'
        }`}
        title={isPlaying ? 'Pause voice' : 'Listen with Gemini TTS'}
      >
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-700 dark:text-zinc-300" />
        ) : isPlaying ? (
          <div className="flex items-center gap-1">
            <span className="flex items-end gap-0.5 h-3 w-3">
              <span className="w-0.5 bg-white dark:bg-zinc-900 h-full animate-bounce" />
              <span className="w-0.5 bg-white dark:bg-zinc-900 h-2/3 animate-bounce delay-75" />
              <span className="w-0.5 bg-white dark:bg-zinc-900 h-full animate-bounce delay-150" />
            </span>
            <span>Playing</span>
          </div>
        ) : (
          <>
            <Volume2 className="w-3.5 h-3.5" />
            <span>Read aloud</span>
          </>
        )}
      </button>

      {isPlaying && (
        <button
          onClick={handleStop}
          className="p-1 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs transition-colors cursor-pointer"
          title="Stop reading"
        >
          <Square className="w-3 h-3 fill-current" />
        </button>
      )}
    </div>
  );
};
