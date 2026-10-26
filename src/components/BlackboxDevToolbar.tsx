import React, { useState } from 'react';
import {
  Code,
  Bug,
  Zap,
  FlaskConical,
  Languages,
  BookOpen,
  Database,
  Binary,
  Image as ImageIcon,
  GitCommit,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { BlackboxDevMode } from '../types/chat';

interface BlackboxDevToolbarProps {
  currentMode: BlackboxDevMode;
  onSelectMode: (mode: BlackboxDevMode) => void;
  targetLanguage: string;
  onSelectLanguage: (lang: string) => void;
  onOpenStudio?: () => void;
}

export const BLACKBOX_MODES: Array<{
  id: BlackboxDevMode;
  label: string;
  icon: any;
  color: string;
  placeholder: string;
}> = [
  {
    id: 'general',
    label: 'Default',
    icon: Sparkles,
    color: 'text-indigo-400',
    placeholder: 'Ask anything, formulate ideas, paste code or request analysis...',
  },
  {
    id: 'code_gen',
    label: 'Code Gen',
    icon: Code,
    color: 'text-cyan-400',
    placeholder: 'Describe the feature, function, or full component to generate...',
  },
  {
    id: 'debugger',
    label: 'Bug Hunter',
    icon: Bug,
    color: 'text-rose-400',
    placeholder: 'Paste your buggy code or stack trace to diagnose and fix...',
  },
  {
    id: 'refactor',
    label: 'Optimize & Big-O',
    icon: Zap,
    color: 'text-amber-400',
    placeholder: 'Paste code to optimize time & memory complexity, remove code smells...',
  },
  {
    id: 'unit_test',
    label: 'Unit Tests',
    icon: FlaskConical,
    color: 'text-emerald-400',
    placeholder: 'Paste code to generate comprehensive unit tests with edge cases...',
  },
  {
    id: 'translate',
    label: 'Code Polyglot',
    icon: Languages,
    color: 'text-purple-400',
    placeholder: 'Paste code to translate to another language...',
  },
  {
    id: 'explain',
    label: 'Explain Code',
    icon: BookOpen,
    color: 'text-blue-400',
    placeholder: 'Paste code to get a line-by-line breakdown and Big-O analysis...',
  },
  {
    id: 'sql',
    label: 'SQL Builder',
    icon: Database,
    color: 'text-teal-400',
    placeholder: 'Describe the query, schema, or reporting need to generate SQL...',
  },
  {
    id: 'regex',
    label: 'Regex Builder',
    icon: Binary,
    color: 'text-orange-400',
    placeholder: 'Describe the pattern you want to match to generate Regex...',
  },
  {
    id: 'image_to_code',
    label: 'Image to Code',
    icon: ImageIcon,
    color: 'text-pink-400',
    placeholder: 'Attach an image or screenshot to extract and reconstruct the code...',
  },
  {
    id: 'git_commit',
    label: 'Git Commit',
    icon: GitCommit,
    color: 'text-lime-400',
    placeholder: 'Paste your git diff or changes to generate conventional commit messages...',
  },
];

export const PROGRAMMING_LANGUAGES = [
  'Auto',
  'TypeScript',
  'Python',
  'JavaScript',
  'Go',
  'Rust',
  'Java',
  'C++',
  'SQL',
  'HTML & Tailwind',
  'CSS',
  'PHP',
  'C#',
  'Kotlin',
  'Swift',
];

export const BlackboxDevToolbar: React.FC<BlackboxDevToolbarProps> = ({
  currentMode,
  onSelectMode,
  targetLanguage,
  onSelectLanguage,
  onOpenStudio,
}) => {
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const activeModeItem = BLACKBOX_MODES.find((m) => m.id === currentMode) || BLACKBOX_MODES[0];

  return (
    <div className="flex items-center justify-between gap-2 px-1 mb-2 text-xs">
      {/* Scrollable Modes Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none flex-1">
        <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-zinc-500 mr-1 hidden sm:inline-block">
          Blackbox AI:
        </span>

        {BLACKBOX_MODES.map((mode) => {
          const Icon = mode.icon;
          const isActive = currentMode === mode.id;

          return (
            <button
              key={mode.id}
              onClick={() => onSelectMode(mode.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-zinc-800 text-white border border-indigo-500/50 shadow-xs'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent'
              }`}
            >
              <Icon className={`w-3 h-3 ${isActive ? mode.color : 'text-zinc-500'}`} />
              <span>{mode.label}</span>
            </button>
          );
        })}
      </div>

      {/* Language Selector Dropdown */}
      <div className="relative shrink-0 flex items-center gap-1.5">
        <button
          onClick={() => setShowLangDropdown(!showLangDropdown)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-mono transition-all cursor-pointer"
        >
          <span>{targetLanguage || 'Language'}</span>
          <ChevronDown className="w-3 h-3 text-zinc-500" />
        </button>

        {showLangDropdown && (
          <div
            className="absolute right-0 bottom-full mb-1.5 w-44 max-h-56 overflow-y-auto rounded-xl bg-[#181926] border border-zinc-700/80 shadow-2xl py-1 z-50 text-xs"
            onClick={() => setShowLangDropdown(false)}
          >
            <div className="px-3 py-1 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
              Target Language
            </div>
            {PROGRAMMING_LANGUAGES.map((lang) => (
              <button
                key={lang}
                onClick={() => onSelectLanguage(lang)}
                className={`w-full text-left px-3 py-1.5 hover:bg-zinc-800/80 transition-colors ${
                  targetLanguage === lang ? 'text-indigo-400 font-semibold' : 'text-zinc-300'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        )}

        {/* Blackbox Studio Quick Button */}
        {onOpenStudio && (
          <button
            onClick={onOpenStudio}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-indigo-600/20 to-purple-600/20 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-medium transition-all shadow-xs"
            title="Open Blackbox Code Studio"
          >
            <Zap className="w-3 h-3 text-amber-400" />
            <span>Studio</span>
          </button>
        )}
      </div>
    </div>
  );
};
