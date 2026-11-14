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
    color: 'text-zinc-700',
    placeholder: 'Ask anything, formulate ideas, paste code or request analysis...',
  },
  {
    id: 'code_gen',
    label: 'Code Gen',
    icon: Code,
    color: 'text-zinc-800',
    placeholder: 'Describe the feature, function, or full component to generate...',
  },
  {
    id: 'debugger',
    label: 'Bug Hunter',
    icon: Bug,
    color: 'text-rose-600',
    placeholder: 'Paste your buggy code or stack trace to diagnose and fix...',
  },
  {
    id: 'refactor',
    label: 'Optimize & Big-O',
    icon: Zap,
    color: 'text-amber-600',
    placeholder: 'Paste code to optimize time & memory complexity, remove code smells...',
  },
  {
    id: 'unit_test',
    label: 'Unit Tests',
    icon: FlaskConical,
    color: 'text-emerald-600',
    placeholder: 'Paste code to generate comprehensive unit tests with edge cases...',
  },
  {
    id: 'translate',
    label: 'Code Polyglot',
    icon: Languages,
    color: 'text-purple-600',
    placeholder: 'Paste code to translate to another language...',
  },
  {
    id: 'explain',
    label: 'Explain Code',
    icon: BookOpen,
    color: 'text-zinc-700',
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

        {BLACKBOX_MODES.map((mode) => {
          const Icon = mode.icon;
          const isActive = currentMode === mode.id;

          return (
            <button
              key={mode.id}
              onClick={() => onSelectMode(mode.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border border-zinc-900 dark:border-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-transparent'
              }`}
            >
              <Icon className={`w-3 h-3 ${isActive ? 'text-white dark:text-zinc-900' : 'text-zinc-500 dark:text-zinc-400'}`} />
              <span>{mode.label}</span>
            </button>
          );
        })}
      </div>

      {/* Language Selector Dropdown */}
      <div className="relative shrink-0 flex items-center gap-1.5">
        <button
          onClick={() => setShowLangDropdown(!showLangDropdown)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-mono transition-all cursor-pointer shadow-xs"
        >
          <span>{targetLanguage || 'Language'}</span>
          <ChevronDown className="w-3 h-3 text-zinc-500 dark:text-zinc-400" />
        </button>

        {showLangDropdown && (
          <div
            className="absolute right-0 bottom-full mb-1.5 w-44 max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl py-1 z-50 text-xs"
            onClick={() => setShowLangDropdown(false)}
          >
            <div className="px-3 py-1 text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Target Language
            </div>
            {PROGRAMMING_LANGUAGES.map((lang) => (
              <button
                key={lang}
                onClick={() => onSelectLanguage(lang)}
                className={`w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer ${
                  targetLanguage === lang ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        )}

        {/* Studio Quick Button */}
        {onOpenStudio && (
          <button
            onClick={onOpenStudio}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-100 border border-zinc-900 dark:border-white text-xs font-medium transition-all shadow-xs cursor-pointer"
            title="Open Developer Code Studio"
          >
            <Zap className="w-3 h-3 text-amber-300 dark:text-amber-500" />
            <span>Studio</span>
          </button>
        )}
      </div>
    </div>
  );
};
