import React, { useState } from 'react';
import {
  X,
  Code2,
  Bug,
  Zap,
  FlaskConical,
  Languages,
  BookOpen,
  ArrowRight,
  Upload,
  Database,
  Binary,
  GitCommit,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { BlackboxDevMode } from '../types/chat';
import { PROGRAMMING_LANGUAGES } from './BlackboxDevToolbar';

interface BlackboxStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunAction: (codeOrPrompt: string, mode: BlackboxDevMode, targetLang: string) => void;
}

export const BlackboxStudioModal: React.FC<BlackboxStudioModalProps> = ({
  isOpen,
  onClose,
  onRunAction,
}) => {
  const [selectedAction, setSelectedAction] = useState<BlackboxDevMode>('debugger');
  const [sourceCode, setSourceCode] = useState('');
  const [language, setLanguage] = useState('TypeScript');
  const [targetLang, setTargetLang] = useState('Python');
  const [extraContext, setExtraContext] = useState('');

  if (!isOpen) return null;

  const studioTools: Array<{
    id: BlackboxDevMode;
    title: string;
    description: string;
    icon: any;
    color: string;
  }> = [
    {
      id: 'debugger',
      title: 'Bug Hunter & Debugger',
      description: 'Pinpoint root cause of exceptions, logic bugs, race conditions, and get pristine fixes.',
      icon: Bug,
      color: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    },
    {
      id: 'refactor',
      title: 'Performance Optimizer & Refactor',
      description: 'Optimize Big-O algorithmic complexity, reduce memory footprint, and remove code smells.',
      icon: Zap,
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    },
    {
      id: 'unit_test',
      title: 'Unit Test Suite Generator',
      description: 'Generate production-grade unit tests covering happy paths, edge cases, and mocks.',
      icon: FlaskConical,
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    },
    {
      id: 'translate',
      title: 'Code Polyglot Translator',
      description: 'Convert source code into idiomatic, typed code in any other language.',
      icon: Languages,
      color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    },
    {
      id: 'explain',
      title: 'Code Explainer & Big-O Analysis',
      description: 'Comprehensive step-by-step breakdown with asymptotic time and space complexity.',
      icon: BookOpen,
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    },
    {
      id: 'sql',
      title: 'SQL Architect & Optimizer',
      description: 'Generate high-performance queries, schema migrations, and indexing strategies.',
      icon: Database,
      color: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
    },
    {
      id: 'regex',
      title: 'Regex Pattern Generator',
      description: 'Create bulletproof regular expressions with detailed token explanations and test cases.',
      icon: Binary,
      color: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
    },
    {
      id: 'git_commit',
      title: 'Semantic Git Commit Generator',
      description: 'Generate conventional commit messages (feat:, fix:) and pull request descriptions from diffs.',
      icon: GitCommit,
      color: 'text-lime-400 bg-lime-500/10 border-lime-500/20',
    },
  ];

  const handleExecute = () => {
    let prompt = '';

    if (selectedAction === 'translate') {
      prompt = `Translate this ${language} code into idiomatic, production-grade ${targetLang}:\n\n\`\`\`${language.toLowerCase()}\n${sourceCode}\n\`\`\`\n\n${extraContext ? `Additional requirements: ${extraContext}` : ''}`;
    } else if (selectedAction === 'debugger') {
      prompt = `Debug and fix this ${language} code. Identify the root cause and provide the complete corrected code:\n\n\`\`\`${language.toLowerCase()}\n${sourceCode}\n\`\`\`\n\n${extraContext ? `Error or symptoms: ${extraContext}` : ''}`;
    } else if (selectedAction === 'refactor') {
      prompt = `Refactor and optimize this ${language} code for maximum performance, Big-O efficiency, and readability:\n\n\`\`\`${language.toLowerCase()}\n${sourceCode}\n\`\`\`\n\n${extraContext ? `Optimization goals: ${extraContext}` : ''}`;
    } else if (selectedAction === 'unit_test') {
      prompt = `Generate a comprehensive unit test suite with mock dependencies and edge cases for this ${language} code:\n\n\`\`\`${language.toLowerCase()}\n${sourceCode}\n\`\`\`\n\n${extraContext ? `Testing notes: ${extraContext}` : ''}`;
    } else if (selectedAction === 'explain') {
      prompt = `Explain this ${language} code step-by-step and provide a thorough Big-O time and space complexity analysis:\n\n\`\`\`${language.toLowerCase()}\n${sourceCode}\n\`\`\`\n\n${extraContext ? `Focus on: ${extraContext}` : ''}`;
    } else if (selectedAction === 'sql') {
      prompt = `Generate/optimize SQL query for the following schema or goal:\n\n\`\`\`sql\n${sourceCode}\n\`\`\`\n\n${extraContext ? `Requirements: ${extraContext}` : ''}`;
    } else if (selectedAction === 'regex') {
      prompt = `Build a bulletproof regular expression with test cases based on:\n\n${sourceCode}\n\n${extraContext ? `Requirements: ${extraContext}` : ''}`;
    } else if (selectedAction === 'git_commit') {
      prompt = `Generate semantic conventional git commit messages and PR overview based on this diff / changes:\n\n\`\`\`\n${sourceCode}\n\`\`\`\n\n${extraContext ? `Context: ${extraContext}` : ''}`;
    }

    onRunAction(prompt, selectedAction, selectedAction === 'translate' ? targetLang : language);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#12131d] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/80 bg-[#171826]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-400 text-white shadow-md">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">Blackbox AI Developer Studio</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  ALL FEATURES ACTIVE
                </span>
              </div>
              <p className="text-xs text-zinc-400">Specialized copilots for debugging, refactoring, polyglot translation, and unit tests</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Action Grid */}
          <div>
            <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2.5 block">
              1. Select Blackbox Developer Tool
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
              {studioTools.map((tool) => {
                const Icon = tool.icon;
                const isSelected = selectedAction === tool.id;

                return (
                  <button
                    key={tool.id}
                    onClick={() => setSelectedAction(tool.id)}
                    className={`flex flex-col p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/15 shadow-md shadow-indigo-500/10'
                        : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className={`p-1.5 rounded-lg border ${tool.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />}
                    </div>
                    <div className="font-semibold text-xs text-zinc-100">{tool.title}</div>
                    <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                      {tool.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Code Input & Language Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                2. Input Source Code / Query
              </label>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <span>Language:</span>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
                  >
                    {PROGRAMMING_LANGUAGES.filter((l) => l !== 'Auto').map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedAction === 'translate' && (
                  <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                    <span>Target:</span>
                    <select
                      value={targetLang}
                      onChange={(e) => setTargetLang(e.target.value)}
                      className="bg-indigo-950/40 border border-indigo-500/40 rounded-lg px-2 py-1 text-xs text-indigo-200 focus:outline-none focus:border-indigo-400"
                    >
                      {PROGRAMMING_LANGUAGES.filter((l) => l !== 'Auto').map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            <textarea
              rows={8}
              value={sourceCode}
              onChange={(e) => setSourceCode(e.target.value)}
              placeholder="Paste code snippet, stack trace, SQL query, or function here..."
              className="w-full p-3.5 rounded-xl bg-[#0c0d15] border border-zinc-800 text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 leading-relaxed resize-none shadow-inner"
            />
          </div>

          {/* Optional Extra Context */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Additional Context / Error Message / Edge Cases (Optional)</span>
            </label>
            <input
              type="text"
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
              placeholder="e.g. Memory leak on high load, TypeError: Cannot read property 'map' of undefined..."
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-800/80 bg-[#161722] flex items-center justify-between">
          <div className="text-xs text-zinc-500 flex items-center gap-1.5 font-mono">
            <span>Powered by Blackbox AI Engine & Gemini 3.8</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExecute}
              disabled={!sourceCode.trim()}
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold shadow-lg transition-all ${
                sourceCode.trim()
                  ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white cursor-pointer shadow-indigo-600/30'
                  : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
              }`}
            >
              <span>Run in Blackbox AI</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
