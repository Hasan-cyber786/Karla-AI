import React from 'react';

interface EmptyChatHeroProps {
  onSelectPrompt?: (prompt: string) => void;
  selectedModel?: string;
}

export const EmptyChatHero: React.FC<EmptyChatHeroProps> = () => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none animate-in fade-in duration-300 min-h-[50vh]">
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-white tracking-tight">
        Hey! there
      </h1>
    </div>
  );
};
